const { Types } = require("mongoose");
const orderModel = require("../models/orderModel");
const productModel = require("../models/productModel");
const categoryModel = require("../models/categoryModel");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const reviewModel = require("../models/reviewModel");
const payoutModel = require("../models/payoutModel");
const { SHOP_STATUSES } = require("../models/orderModel");
const { SELLER_STATUSES } = require("../models/sellerModel");
const { currency, analyticsTimezone } = require("../utiles/shopConfig");
const dates = require("../utiles/zonedDates");

// Statistiques de la plateforme (admin) ou d'une boutique (vendeur).
//
// Règles communes :
// - une vente = une commande PAYÉE, datée de son paiement (payment.paidAt) ;
// - seules les commandes dans la devise actuelle sont comptées ;
// - montants en unités mineures entières ;
// - jours, semaines (du lundi) et heures dans le fuseau ANALYTICS_TIMEZONE ;
// - pour un vendeur, seule SA partie de chaque commande compte (sous-total,
//   livraison et commission de sa boutique).

const LOW_STOCK = 5; // stock faible : 5 unités ou moins
const TOP_PRODUCTS = 10;
const TOP_SELLERS = 10;
const TOP_CATEGORIES = 7; // + « Autres »
const TOP_REGIONS = 9; // + « Autres »
const HISTOGRAM_BINS = 10;
const HOUR_MS = 60 * 60 * 1000;

const objectId = (id) => new Types.ObjectId(String(id));

// ---------------------------------------------------------------- période

// Période demandée, période précédente de même durée, et regroupement.
const resolveRange = (query = {}, timezone = analyticsTimezone()) => {
  const to = query.to ?? dates.todayIn(timezone);
  const from = query.from ?? dates.addDays(to, -29);
  const days = dates.daysBetween(from, to);
  const granularity = query.granularity ?? (days <= 31 ? "day" : days <= 183 ? "week" : "month");
  const previousTo = dates.addDays(from, -1);
  const previousFrom = dates.addDays(from, -days);
  const bounds = (a, b) => ({
    from: a,
    to: b,
    start: dates.zonedMidnight(a, timezone),
    end: dates.zonedMidnight(dates.addDays(b, 1), timezone), // exclu
  });
  return { ...bounds(from, to), days, granularity, timezone, previous: bounds(previousFrom, previousTo) };
};

// Clés des intervalles de la courbe (AAAA-MM-JJ du premier jour), même vides.
const periodKeys = (from, to, granularity) => {
  const first = { day: from, week: dates.startOfWeek(from), month: dates.startOfMonth(from) }[granularity];
  const next = {
    day: (d) => dates.addDays(d, 1),
    week: (d) => dates.addDays(d, 7),
    month: (d) => dates.addMonths(d, 1),
  }[granularity];
  const keys = [];
  for (let key = first; key <= to; key = next(key)) keys.push(key);
  return keys;
};

// ------------------------------------------------------- étapes communes

const paidMatch = (scope, start, end) => ({
  status: "paid",
  currency: currency(),
  "payment.paidAt": { $gte: start, $lt: end },
  ...(scope.sellerId && { "shops.sellerId": scope.sellerId }),
});

// Une ligne par partie de boutique (celle du vendeur seulement, pour un vendeur).
const shopRows = (scope, start, end) => [
  { $match: paidMatch(scope, start, end) },
  { $unwind: "$shops" },
  ...(scope.sellerId ? [{ $match: { "shops.sellerId": scope.sellerId } }] : []),
];

// Regroupe les lignes en une par commande (montants limités au périmètre).
const byOrder = {
  $group: {
    _id: "$_id",
    customerId: { $first: "$customerId" },
    paidAt: { $first: "$payment.paidAt" },
    region: { $first: "$shippingAddress.region" },
    total: { $sum: "$shops.total" },
    commission: { $sum: { $ifNull: ["$shops.commission", 0] } },
    units: { $sum: { $sum: "$shops.items.quantity" } },
  },
};

const salesTotals = {
  revenue: { $sum: "$total" },
  orders: { $sum: 1 },
  commission: { $sum: "$commission" },
  units: { $sum: "$units" },
};

const withDerived = (row) => ({
  revenue: row.revenue,
  orders: row.orders,
  units: row.units,
  commission: row.commission,
  net: row.revenue - row.commission,
  averageOrder: row.orders ? Math.round(row.revenue / row.orders) : 0,
});

const EMPTY_SALES = { revenue: 0, orders: 0, commission: 0, units: 0 };

// ----------------------------------------------------------------- ventes

const salesOf = async (scope, { start, end }) => {
  const [row] = await orderModel.aggregate([
    ...shopRows(scope, start, end),
    byOrder,
    { $group: { _id: null, ...salesTotals, customers: { $addToSet: "$customerId" } } },
    { $addFields: { customers: { $size: "$customers" } } },
  ]);
  return { ...withDerived(row ?? EMPTY_SALES), customers: row?.customers ?? 0 };
};

const seriesOf = async (scope, { from, to, start, end }, granularity, timezone) => {
  const rows = await orderModel.aggregate([
    ...shopRows(scope, start, end),
    byOrder,
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            timezone,
            date: { $dateTrunc: { date: "$paidAt", unit: granularity, timezone, startOfWeek: "monday" } },
          },
        },
        ...salesTotals,
      },
    },
  ]);
  const byKey = new Map(rows.map((r) => [r._id, r]));
  return periodKeys(from, to, granularity).map((period) => ({
    period,
    ...withDerived(byKey.get(period) ?? EMPTY_SALES),
  }));
};

// Paiements commencés dans la période (commandes créées), et ce qu'ils sont devenus.
const checkoutOf = async (scope, { start, end }) => {
  const rows = await orderModel.aggregate([
    {
      $match: {
        currency: currency(),
        createdAt: { $gte: start, $lt: end },
        ...(scope.sellerId && { "shops.sellerId": scope.sellerId }),
      },
    },
    { $group: { _id: { status: "$status", reason: "$cancelReason" }, count: { $sum: 1 } } },
  ]);
  const count = (status, reason) =>
    rows.filter((r) => r._id.status === status && (!reason || r._id.reason === reason)).reduce((s, r) => s + r.count, 0);
  const paid = count("paid");
  const waiting = count("pending_payment");
  const started = rows.reduce((s, r) => s + r.count, 0);
  const settled = started - waiting;
  return {
    started,
    paid,
    waiting,
    cancelled: count("cancelled", "customer"),
    expired: count("cancelled", "expired"),
    // Part des paiements terminés (payés ou abandonnés) qui ont abouti.
    conversionRate: settled ? Math.round((paid / settled) * 1000) / 10 : null,
  };
};

// ------------------------------------------------------------- répartitions

const niceStep = (raw) => {
  if (raw <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const m = raw / power;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * power;
};

// Histogramme des montants des commandes, en intervalles « ronds ».
const histogramOf = async (scope, { start, end }, { min, max }) => {
  // Montant unique (une seule commande, ou toutes égales) : intervalles autour de lui.
  const step = niceStep((max - min || max || 1) / HISTOGRAM_BINS);
  const boundaries = [Math.floor(min / step) * step];
  while (boundaries[boundaries.length - 1] <= max) boundaries.push(boundaries[boundaries.length - 1] + step);
  const rows = await orderModel.aggregate([
    ...shopRows(scope, start, end),
    byOrder,
    { $bucket: { groupBy: "$total", boundaries, default: "other", output: { count: { $sum: 1 } } } },
  ]);
  const byMin = new Map(rows.map((r) => [r._id, r.count]));
  return boundaries.slice(0, -1).map((lower, i) => ({ min: lower, max: boundaries[i + 1], count: byMin.get(lower) ?? 0 }));
};

// Garde les n premiers, et regroupe le reste dans une ligne « Autres ».
const topWithOthers = (rows, n, makeOthers) => {
  if (rows.length <= n + 1) return rows;
  const rest = rows.slice(n);
  return [...rows.slice(0, n), makeOthers(rest)];
};

const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0);

const categoriesOf = async (products) => {
  if (!products.length) return [];
  const found = await productModel
    .find({ _id: { $in: products.map((p) => p._id) } })
    .select("categoryId")
    .lean();
  const categoryOf = new Map(found.map((p) => [String(p._id), String(p.categoryId)]));
  const names = new Map(
    (
      await categoryModel
        .find({ _id: { $in: [...new Set(categoryOf.values())] } })
        .select("name")
        .lean()
    ).map((c) => [String(c._id), c.name])
  );
  const totals = new Map();
  for (const p of products) {
    const categoryId = categoryOf.get(String(p._id));
    const key = categoryId && names.has(categoryId) ? categoryId : "unknown";
    const row = totals.get(key) ?? {
      id: key === "unknown" ? null : key,
      name: names.get(key) ?? "Produits supprimés",
      revenue: 0,
      units: 0,
    };
    row.revenue += p.revenue;
    row.units += p.units;
    totals.set(key, row);
  }
  const sorted = [...totals.values()].sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));
  return topWithOthers(sorted, TOP_CATEGORIES, (rest) => ({
    id: null,
    name: "Autres",
    revenue: sum(rest, "revenue"),
    units: sum(rest, "units"),
  }));
};

// Clients de la période : premier achat (dans le périmètre) pendant la période, ou avant.
const buyersOf = async (scope, start, buyerIds) => {
  if (!buyerIds.length) return { buyers: 0, new: 0, returning: 0 };
  const firsts = await orderModel.aggregate([
    {
      $match: {
        status: "paid",
        currency: currency(),
        customerId: { $in: buyerIds },
        ...(scope.sellerId && { "shops.sellerId": scope.sellerId }),
      },
    },
    { $group: { _id: "$customerId", first: { $min: "$payment.paidAt" } } },
  ]);
  const fresh = firsts.filter((f) => f.first >= start).length;
  return { buyers: buyerIds.length, new: fresh, returning: buyerIds.length - fresh };
};

const breakdownOf = async (scope, range) => {
  const { start, end, timezone } = range;
  const [facets] = await orderModel.aggregate([
    ...shopRows(scope, start, end),
    {
      $facet: {
        statuses: [{ $group: { _id: "$shops.status", count: { $sum: 1 } } }],
        products: [
          { $unwind: "$shops.items" },
          {
            $group: {
              _id: "$shops.items.productId",
              name: { $first: "$shops.items.name" },
              revenue: { $sum: "$shops.items.lineTotal" },
              units: { $sum: "$shops.items.quantity" },
            },
          },
          { $sort: { revenue: -1, _id: 1 } },
        ],
        regions: [
          byOrder,
          {
            $group: {
              _id: { $toLower: "$region" },
              region: { $first: "$region" },
              revenue: { $sum: "$total" },
              orders: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1, _id: 1 } },
        ],
        heatmap: [
          byOrder,
          {
            $group: {
              _id: {
                day: { $dayOfWeek: { date: "$paidAt", timezone } },
                hour: { $hour: { date: "$paidAt", timezone } },
              },
              orders: { $sum: 1 },
            },
          },
        ],
        fulfillment: [
          { $match: { "shops.status": "delivered", "shops.statusUpdatedAt": { $type: "date" } } },
          {
            $group: {
              _id: null,
              delivered: { $sum: 1 },
              averageMs: { $avg: { $subtract: ["$shops.statusUpdatedAt", "$payment.paidAt"] } },
            },
          },
        ],
        amounts: [byOrder, { $group: { _id: null, min: { $min: "$total" }, max: { $max: "$total" } } }],
        buyers: [{ $group: { _id: "$customerId" } }],
        // Classement des boutiques : plateforme seulement.
        ...(!scope.sellerId && {
          sellers: [
            {
              $group: {
                _id: "$shops.sellerId",
                shopName: { $first: "$shops.shopName" },
                revenue: { $sum: "$shops.total" },
                orders: { $sum: 1 },
                commission: { $sum: { $ifNull: ["$shops.commission", 0] } },
              },
            },
            { $sort: { revenue: -1, _id: 1 } },
            { $limit: TOP_SELLERS },
          ],
        }),
      },
    },
  ]);

  const statusCount = new Map(facets.statuses.map((s) => [s._id, s.count]));
  const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const cell of facets.heatmap) {
    heatmap[(cell._id.day + 5) % 7][cell._id.hour] = cell.orders; // $dayOfWeek : dimanche = 1 → lundi = 0
  }
  const [amounts] = facets.amounts;
  const [fulfillment] = facets.fulfillment;

  const [categories, histogram, customers] = await Promise.all([
    categoriesOf(facets.products),
    amounts ? histogramOf(scope, range, amounts) : [],
    buyersOf(
      scope,
      start,
      facets.buyers.map((b) => b._id)
    ),
  ]);

  return {
    statuses: SHOP_STATUSES.map((status) => ({ status, count: statusCount.get(status) ?? 0 })),
    categories,
    topProducts: facets.products.slice(0, TOP_PRODUCTS).map((p) => ({
      id: String(p._id),
      name: p.name,
      revenue: p.revenue,
      units: p.units,
    })),
    regions: topWithOthers(
      facets.regions.map((r) => ({ region: r.region, revenue: r.revenue, orders: r.orders })),
      TOP_REGIONS,
      (rest) => ({ region: "Autres", revenue: sum(rest, "revenue"), orders: sum(rest, "orders") })
    ),
    heatmap,
    histogram,
    customers,
    fulfillment: {
      delivered: fulfillment?.delivered ?? 0,
      averageHours: fulfillment ? Math.round((fulfillment.averageMs / HOUR_MS) * 10) / 10 : null,
    },
    ...(!scope.sellerId && {
      topSellers: facets.sellers.map((s) => ({
        id: String(s._id),
        shopName: s.shopName,
        revenue: s.revenue,
        orders: s.orders,
        commission: s.commission,
      })),
    }),
  };
};

// ------------------------------------------------------------- hors ventes

const ratingsOf = async (scope, { start, end }) => {
  const rows = await reviewModel.aggregate([
    { $match: { createdAt: { $gte: start, $lt: end } } },
    ...(scope.sellerId
      ? [
          {
            $lookup: {
              from: productModel.collection.name,
              localField: "productId",
              foreignField: "_id",
              pipeline: [{ $project: { sellerId: 1 } }],
              as: "product",
            },
          },
          { $match: { "product.sellerId": scope.sellerId } },
        ]
      : []),
    { $group: { _id: "$rating", count: { $sum: 1 } } },
  ]);
  const distribution = [1, 2, 3, 4, 5].map((star) => rows.find((r) => r._id === star)?.count ?? 0);
  const count = distribution.reduce((s, c) => s + c, 0);
  const total = distribution.reduce((s, c, i) => s + c * (i + 1), 0);
  return { count, average: count ? Math.round((total / count) * 100) / 100 : null, distribution };
};

// Photo du stock à l'instant présent (ne dépend pas de la période).
const stockOf = async (scope) => {
  const filter = scope.sellerId ? { sellerId: scope.sellerId } : {};
  const [products, outOfStock, low, lowest] = await Promise.all([
    productModel.countDocuments(filter),
    productModel.countDocuments({ ...filter, stock: 0 }),
    productModel.countDocuments({ ...filter, stock: { $gt: 0, $lte: LOW_STOCK } }),
    productModel
      .find({ ...filter, stock: { $lte: LOW_STOCK } })
      .sort({ stock: 1, _id: 1 })
      .limit(5)
      .select("name stock")
      .lean(),
  ]);
  return {
    threshold: LOW_STOCK,
    products,
    outOfStock,
    low,
    lowest: lowest.map((p) => ({ id: String(p._id), name: p.name, stock: p.stock })),
  };
};

const payoutsOf = async (scope, { start, end }) => {
  const base = { currency: currency(), ...(scope.sellerId && { sellerId: scope.sellerId }) };
  const total = async (match) => {
    const [row] = await payoutModel.aggregate([
      { $match: { ...base, ...match } },
      { $group: { _id: null, amount: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);
    return { amount: row?.amount ?? 0, count: row?.count ?? 0 };
  };
  const [paid, pending] = await Promise.all([
    total({ status: "paid", processedAt: { $gte: start, $lt: end } }),
    total({ status: "pending" }),
  ]);
  return { paid, pending };
};

const platformOf = async (range) => {
  const inRange = ({ start, end }) => ({ createdAt: { $gte: start, $lt: end } });
  const [sellerRows, customers, newCustomers, previousNewCustomers, newSellers] = await Promise.all([
    sellerModel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    customerModel.countDocuments(),
    customerModel.countDocuments(inRange(range)),
    customerModel.countDocuments(inRange(range.previous)),
    sellerModel.countDocuments(inRange(range)),
  ]);
  return {
    sellers: Object.fromEntries(SELLER_STATUSES.map((s) => [s, sellerRows.find((r) => r._id === s)?.count ?? 0])),
    customers,
    newCustomers: { current: newCustomers, previous: previousNewCustomers },
    newSellers,
  };
};

// ---------------------------------------------------------------- rapport

// scope : {} pour la plateforme, { sellerId } pour une boutique.
const report = async ({ sellerId } = {}, query = {}) => {
  const scope = sellerId ? { sellerId: objectId(sellerId) } : {};
  const range = resolveRange(query);
  const { granularity, timezone, previous } = range;

  const [sales, previousSales, series, previousSeries, checkout, previousCheckout, breakdown, ratings, stock, payouts, platform] =
    await Promise.all([
      salesOf(scope, range),
      salesOf(scope, previous),
      seriesOf(scope, range, granularity, timezone),
      seriesOf(scope, previous, granularity, timezone),
      checkoutOf(scope, range),
      checkoutOf(scope, previous),
      breakdownOf(scope, range),
      ratingsOf(scope, range),
      stockOf(scope),
      payoutsOf(scope, range),
      sellerId ? null : platformOf(range),
    ]);

  const kpi = (key, current = sales, before = previousSales) => ({ current: current[key], previous: before[key] });

  return {
    scope: sellerId ? "shop" : "platform",
    currency: currency(),
    timezone,
    range: { from: range.from, to: range.to, days: range.days, granularity },
    previousRange: { from: previous.from, to: previous.to },
    kpis: {
      revenue: kpi("revenue"),
      orders: kpi("orders"),
      averageOrder: kpi("averageOrder"),
      units: kpi("units"),
      customers: kpi("customers"),
      commission: kpi("commission"),
      net: kpi("net"),
      conversionRate: kpi("conversionRate", checkout, previousCheckout),
    },
    series: { current: series, previous: previousSeries },
    checkout,
    ...breakdown,
    ratings,
    stock,
    payouts,
    ...(platform && { platform }),
    generatedAt: new Date().toISOString(),
  };
};

module.exports = { report, resolveRange, periodKeys, niceStep };
