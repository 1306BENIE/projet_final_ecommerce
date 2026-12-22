// Tests des statistiques (phase 10) : chiffres de la plateforme (admin) et
// d'une boutique (vendeur), comparés à des valeurs calculées à la main.
// Base MongoDB en mémoire ; les dates sont fixes (novembre 2026).
const { cookieFor, asRole } = require("./helpers");

process.env.CURRENCY = "eur";
delete process.env.ANALYTICS_TIMEZONE; // Africa/Abidjan (UTC+0) par défaut

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const adminModel = require("../models/adminModel");
const orderModel = require("../models/orderModel");
const productModel = require("../models/productModel");
const categoryModel = require("../models/categoryModel");
const reviewModel = require("../models/reviewModel");
const payoutModel = require("../models/payoutModel");
const dates = require("../utiles/zonedDates");
const { periodKeys, niceStep } = require("../services/analytics");

before(startDb);
after(stopDb);

const NOVEMBER = "from=2026-11-01&to=2026-11-30";
const at = (iso) => new Date(iso);

// --------------------------------------------------------------- calendrier
describe("Calendrier dans un fuseau horaire", () => {
  test("minuit local, y compris aux changements d'heure", () => {
    assert.equal(dates.zonedMidnight("2026-11-03", "Africa/Abidjan").toISOString(), "2026-11-03T00:00:00.000Z");
    assert.equal(dates.zonedMidnight("2026-11-03", "Europe/Paris").toISOString(), "2026-11-02T23:00:00.000Z");
    // Passage à l'heure d'été le 29 mars 2026 à Paris.
    assert.equal(dates.zonedMidnight("2026-03-29", "Europe/Paris").toISOString(), "2026-03-28T23:00:00.000Z");
    assert.equal(dates.zonedMidnight("2026-03-30", "Europe/Paris").toISOString(), "2026-03-29T22:00:00.000Z");
  });

  test("jours, semaines du lundi et mois", () => {
    assert.equal(dates.isValidYmd("2026-02-30"), false);
    assert.equal(dates.isValidYmd("2028-02-29"), true);
    assert.equal(dates.addDays("2026-12-30", 3), "2027-01-02");
    assert.equal(dates.daysBetween("2026-11-01", "2026-11-30"), 30);
    assert.equal(dates.startOfWeek("2026-11-01"), "2026-10-26"); // dimanche → lundi précédent
    assert.deepEqual(periodKeys("2026-11-01", "2026-11-16", "week"), ["2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16"]);
    assert.deepEqual(periodKeys("2026-11-15", "2027-01-10", "month"), ["2026-11-01", "2026-12-01", "2027-01-01"]);
    assert.equal(dates.todayIn("Pacific/Kiritimati", at("2026-12-22T12:00:00Z")), "2026-12-23");
  });

  test("intervalles « ronds » de l'histogramme", () => {
    assert.deepEqual([0.4, 1, 1600, 2500, 7000, 12000].map(niceStep), [1, 1, 2000, 5000, 10000, 20000]);
  });
});

// ------------------------------------------------------------------- API
describe("Statistiques de la plateforme et des boutiques", () => {
  let ami;
  let bon;
  let admin;
  let awa;
  let bob;
  let p1;
  let p2;
  let p3;

  const seller = (email) =>
    sellerModel.create({
      name: "Vendeur",
      email,
      password: "hash",
      method: "manually",
      status: "active",
      shopInfo: { shopName: `Boutique ${email}` },
      shopSlug: email.split("@")[0],
    });

  let productCount = 0;
  const product = (owner, category, stock) => {
    productCount += 1;
    return productModel.create({
      sellerId: owner._id,
      categoryId: category._id,
      name: `Produit ${productCount}`,
      slug: `produit-${productCount}-abcdef0${productCount}`,
      brand: "Marque",
      price: 10000,
      discount: 0,
      stock,
      description: "Description du produit.",
      images: [{ url: `https://res.cloudinary.com/test/p${productCount}.png`, publicId: `products/p${productCount}` }],
    });
  };

  // Partie d'une boutique : lignes [produit, prix unitaire, quantité].
  const part = (owner, lines, { commission = 0, status = "pending", statusUpdatedAt } = {}) => {
    const items = lines.map(([p, unitPrice, quantity]) => ({
      productId: p._id,
      name: p.name,
      slug: p.slug,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
    }));
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    return {
      sellerId: owner._id,
      shopName: owner.shopInfo.shopName,
      items,
      subtotal,
      shippingFee: 500,
      total: subtotal + 500,
      commission,
      status,
      statusUpdatedAt,
    };
  };

  // Commande écrite en base ; createdAt forcé (Mongoose le fixe à « maintenant »).
  const order = async (customer, shops, { paidAt, createdAt = paidAt, status = "paid", cancelReason, currency = "eur", region = "Lagunes" }) => {
    const total = shops.reduce((t, s) => t + s.total, 0);
    const doc = await orderModel.create({
      customerId: customer._id,
      currency,
      commissionPercent: 10,
      shops,
      subtotal: total - 500 * shops.length,
      shippingFee: 500 * shops.length,
      total,
      shippingAddress: { fullName: "Client", phone: "+225 07 00 00 00 00", address: "Rue 1", city: "Ville", region },
      status,
      cancelReason,
      expiresAt: new Date(createdAt.getTime() + 31 * 60_000),
      ...(paidAt && { payment: { paidAt } }),
    });
    await orderModel.collection.updateOne({ _id: doc._id }, { $set: { createdAt } });
    return doc;
  };

  const backdate = (model, doc, createdAt) => model.collection.updateOne({ _id: doc._id }, { $set: { createdAt } });

  const get = (user, url) => request(app).get(`/api${url}`).set("Cookie", cookieFor(user));

  beforeEach(async () => {
    await clearDb();
    delete process.env.ANALYTICS_TIMEZONE;
    ami = await seller("ami@test.com");
    bon = await seller("bon@test.com");
    admin = await adminModel.create({ name: "Admin", email: "admin@test.com", password: "x", image: "a.png" });
    [awa, bob] = await customerModel.create([
      { name: "Awa", email: "awa@test.com", password: "x", method: "manually" },
      { name: "Bob", email: "bob@test.com", password: "x", method: "manually" },
    ]);
    await backdate(customerModel, awa, at("2026-10-01T09:00:00Z"));
    await backdate(customerModel, bob, at("2026-11-03T09:00:00Z"));

    const [shoes, bags] = await categoryModel.create([
      { name: "Chaussures", slug: "chaussures", image: "https://x/c.png" },
      { name: "Sacs", slug: "sacs", image: "https://x/s.png" },
    ]);
    p1 = await product(ami, shoes, 0);
    p2 = await product(ami, bags, 3);
    p3 = await product(bon, shoes, 50);

    // O1 — lundi 2 nov. 10 h 15, Awa : Ami (livrée en 48 h) + Bon (expédiée).
    await order(
      awa,
      [
        part(ami, [[p1, 4000, 2]], { commission: 800, status: "delivered", statusUpdatedAt: at("2026-11-04T10:15:00Z") }),
        part(bon, [[p3, 6000, 1]], { commission: 600, status: "shipped" }),
      ],
      { paidAt: at("2026-11-02T10:15:00Z") }
    );
    // O2 — mardi 3 nov. 23 h 30 (UTC), Bob : Ami.
    await order(bob, [part(ami, [[p2, 2000, 1]], { commission: 200 })], {
      paidAt: at("2026-11-03T23:30:00Z"),
      region: "Savanes",
    });
    // O3 — vendredi 20 nov. 8 h, Awa : Bon.
    await order(awa, [part(bon, [[p3, 6000, 3]], { commission: 1800, status: "processing" })], {
      paidAt: at("2026-11-20T08:00:00Z"),
      region: "lagunes",
    });
    // O4 — période précédente (15 oct.), Awa : Ami.
    await order(awa, [part(ami, [[p1, 4000, 1]], { commission: 400, status: "delivered" })], {
      paidAt: at("2026-10-15T12:00:00Z"),
    });
    // Commandes qui ne sont pas des ventes de novembre en euros.
    await order(bob, [part(ami, [[p2, 2000, 1]])], { createdAt: at("2026-11-10T10:00:00Z"), status: "cancelled", cancelReason: "expired" });
    await order(bob, [part(bon, [[p3, 6000, 1]])], { createdAt: at("2026-11-29T10:00:00Z"), status: "pending_payment" });
    await order(awa, [part(bon, [[p3, 6000, 1]])], { createdAt: at("2026-11-12T10:00:00Z"), status: "cancelled", cancelReason: "customer" });
    await order(awa, [part(ami, [[p1, 4000, 5]])], { paidAt: at("2026-11-05T10:00:00Z"), currency: "xof" });

    // Avis : deux en novembre, un en octobre (hors période).
    const review = (p, customer, rating, createdAt) =>
      reviewModel
        .create({ productId: p._id, customerId: customer._id, authorName: customer.name, rating, comment: "Avis de test." })
        .then((r) => backdate(reviewModel, r, createdAt));
    await review(p1, awa, 5, at("2026-11-06T10:00:00Z"));
    await review(p3, bob, 3, at("2026-11-21T10:00:00Z"));
    await review(p2, awa, 1, at("2026-10-20T10:00:00Z"));

    await payoutModel.create([
      { sellerId: ami._id, amount: 5000, currency: "eur", status: "paid", method: "manual", reference: "OM-1", processedAt: at("2026-11-25T10:00:00Z") },
      { sellerId: bon._id, amount: 3000, currency: "eur", status: "pending" },
    ]);
  });

  test("sans session → 401 ; mauvais rôle → 403", async () => {
    assert.equal((await request(app).get("/api/admin/analytics")).status, 401);
    assert.equal((await request(app).get("/api/seller/analytics")).status, 401);
    assert.equal((await request(app).get("/api/admin/analytics").set("Cookie", asRole("seller"))).status, 403);
    assert.equal((await request(app).get("/api/seller/analytics").set("Cookie", asRole("admin"))).status, 403);
  });

  test("période invalide → 400 avec un message clair", async () => {
    const cases = [
      ["from=2026-11-01", "Indiquez la date de début et la date de fin"],
      ["to=2026-11-30", "Indiquez la date de début et la date de fin"],
      ["from=2026-11-30&to=2026-11-01", "La date de début doit précéder la date de fin"],
      ["from=2026-02-30&to=2026-03-10", "Date de début : date invalide (AAAA-MM-JJ)"],
      ["from=2024-01-01&to=2026-11-30", "Période trop longue : deux ans maximum"],
      ["from=2025-01-01&to=2026-11-30&granularity=day", "Au-delà d'un an, regroupez par semaine ou par mois"],
      [`${NOVEMBER}&granularity=hour`, "Regroupement invalide (day, week ou month)"],
    ];
    for (const [query, error] of cases) {
      const res = await get(admin, `/admin/analytics?${query}`);
      assert.equal(res.status, 400, query);
      assert.equal(res.body.error, error, query);
    }
  });

  test("admin : indicateurs de la période et de la période précédente", async () => {
    const res = await get(admin, `/admin/analytics?${NOVEMBER}`);
    assert.equal(res.status, 200);
    const r = res.body;
    assert.equal(r.scope, "platform");
    assert.equal(r.currency, "eur");
    assert.equal(r.timezone, "Africa/Abidjan");
    assert.deepEqual(r.range, { from: "2026-11-01", to: "2026-11-30", days: 30, granularity: "day" });
    assert.deepEqual(r.previousRange, { from: "2026-10-02", to: "2026-10-31" });
    assert.deepEqual(r.kpis.revenue, { current: 36000, previous: 4500 });
    assert.deepEqual(r.kpis.orders, { current: 3, previous: 1 });
    assert.deepEqual(r.kpis.averageOrder, { current: 12000, previous: 4500 });
    assert.deepEqual(r.kpis.units, { current: 7, previous: 1 });
    assert.deepEqual(r.kpis.customers, { current: 2, previous: 1 });
    assert.deepEqual(r.kpis.commission, { current: 3400, previous: 400 });
    assert.deepEqual(r.kpis.net, { current: 32600, previous: 4100 });
    // Paiements commencés en novembre (en euros) : 3 payés, 1 en cours, 1 expiré, 1 annulé.
    assert.deepEqual(r.checkout, { started: 6, paid: 3, waiting: 1, cancelled: 1, expired: 1, conversionRate: 60 });
    assert.deepEqual(r.kpis.conversionRate, { current: 60, previous: 100 });
  });

  test("admin : courbe par jour, avec la période précédente", async () => {
    const { series } = (await get(admin, `/admin/analytics?${NOVEMBER}`)).body;
    assert.equal(series.current.length, 30);
    assert.equal(series.previous.length, 30);
    const day = (key) => series.current.find((p) => p.period === key);
    assert.deepEqual(day("2026-11-02"), { period: "2026-11-02", revenue: 15000, orders: 1, units: 3, commission: 1400, net: 13600, averageOrder: 15000 });
    assert.equal(day("2026-11-03").revenue, 2500);
    assert.equal(day("2026-11-20").revenue, 18500);
    assert.equal(day("2026-11-04").revenue, 0);
    assert.equal(series.current.reduce((s, p) => s + p.revenue, 0), 36000);
    assert.equal(series.previous.find((p) => p.period === "2026-10-15").revenue, 4500);
  });

  test("admin : répartitions (statuts, catégories, produits, boutiques, régions)", async () => {
    const r = (await get(admin, `/admin/analytics?${NOVEMBER}`)).body;
    assert.deepEqual(r.statuses, [
      { status: "pending", count: 1 },
      { status: "processing", count: 1 },
      { status: "shipped", count: 1 },
      { status: "delivered", count: 1 },
    ]);
    assert.deepEqual(
      r.categories.map((c) => [c.name, c.revenue, c.units]),
      [
        ["Chaussures", 32000, 6],
        ["Sacs", 2000, 1],
      ]
    );
    assert.deepEqual(
      r.topProducts.map((p) => [p.id, p.revenue, p.units]),
      [
        [String(p3._id), 24000, 4],
        [String(p1._id), 8000, 2],
        [String(p2._id), 2000, 1],
      ]
    );
    assert.deepEqual(
      r.topSellers.map((s) => [s.id, s.revenue, s.orders, s.commission]),
      [
        [String(bon._id), 25000, 2, 2400],
        [String(ami._id), 11000, 2, 1000],
      ]
    );
    // « Lagunes » et « lagunes » sont la même région.
    assert.deepEqual(
      r.regions.map((g) => [g.region.toLowerCase(), g.revenue, g.orders]),
      [
        ["lagunes", 33500, 2],
        ["savanes", 2500, 1],
      ]
    );
  });

  test("admin : carte de chaleur, histogramme, clients, livraison, avis, stock, retraits", async () => {
    const r = (await get(admin, `/admin/analytics?${NOVEMBER}`)).body;
    // Lignes : lundi → dimanche ; colonnes : 0 h → 23 h.
    assert.equal(r.heatmap.length, 7);
    assert.equal(r.heatmap[0][10], 1);
    assert.equal(r.heatmap[1][23], 1);
    assert.equal(r.heatmap[4][8], 1);
    assert.equal(r.heatmap.flat().reduce((s, n) => s + n, 0), 3);
    // Montants 2 500, 15 000 et 18 500 → intervalles de 2 000 à partir de 2 000.
    assert.equal(r.histogram.length, 9);
    assert.deepEqual(r.histogram[0], { min: 2000, max: 4000, count: 1 });
    assert.deepEqual(r.histogram[6], { min: 14000, max: 16000, count: 1 });
    assert.deepEqual(r.histogram[8], { min: 18000, max: 20000, count: 1 });
    assert.equal(r.histogram.reduce((s, b) => s + b.count, 0), 3);
    // Awa avait déjà acheté en octobre ; Bob achète pour la première fois.
    assert.deepEqual(r.customers, { buyers: 2, new: 1, returning: 1 });
    assert.deepEqual(r.fulfillment, { delivered: 1, averageHours: 48 });
    assert.deepEqual(r.ratings, { count: 2, average: 4, distribution: [0, 0, 1, 0, 1] });
    assert.equal(r.stock.products, 3);
    assert.equal(r.stock.outOfStock, 1);
    assert.equal(r.stock.low, 1);
    assert.deepEqual(r.stock.lowest.map((p) => [p.id, p.stock]), [
      [String(p1._id), 0],
      [String(p2._id), 3],
    ]);
    assert.deepEqual(r.payouts, { paid: { amount: 5000, count: 1 }, pending: { amount: 3000, count: 1 } });
    assert.deepEqual(r.platform, {
      sellers: { pending: 0, active: 2, deactive: 0 },
      customers: 2,
      newCustomers: { current: 1, previous: 0 },
      newSellers: 0,
    });
  });

  test("vendeur : seulement sa partie des commandes, sans données de la plateforme", async () => {
    const res = await get(ami, `/seller/analytics?${NOVEMBER}`);
    assert.equal(res.status, 200);
    const r = res.body;
    assert.equal(r.scope, "shop");
    assert.deepEqual(r.kpis.revenue, { current: 11000, previous: 4500 });
    assert.deepEqual(r.kpis.orders, { current: 2, previous: 1 });
    assert.deepEqual(r.kpis.averageOrder, { current: 5500, previous: 4500 });
    assert.deepEqual(r.kpis.commission, { current: 1000, previous: 400 });
    assert.deepEqual(r.kpis.net, { current: 10000, previous: 4100 });
    assert.deepEqual(r.checkout, { started: 3, paid: 2, waiting: 0, cancelled: 0, expired: 1, conversionRate: 66.7 });
    assert.deepEqual(
      r.categories.map((c) => [c.name, c.revenue]),
      [
        ["Chaussures", 8000],
        ["Sacs", 2000],
      ]
    );
    assert.deepEqual(
      r.topProducts.map((p) => p.id),
      [String(p1._id), String(p2._id)]
    );
    assert.deepEqual(r.customers, { buyers: 2, new: 1, returning: 1 });
    assert.deepEqual(r.ratings, { count: 1, average: 5, distribution: [0, 0, 0, 0, 1] });
    assert.deepEqual([r.stock.products, r.stock.outOfStock, r.stock.low], [2, 1, 1]);
    assert.deepEqual(r.payouts, { paid: { amount: 5000, count: 1 }, pending: { amount: 0, count: 0 } });
    assert.deepEqual(r.fulfillment, { delivered: 1, averageHours: 48 });
    assert.equal(r.topSellers, undefined);
    assert.equal(r.platform, undefined);
    // Rien de la boutique de Bon.
    assert.equal(JSON.stringify(r).includes(String(p3._id)), false);
    assert.equal(JSON.stringify(r).includes(String(bon._id)), false);
  });

  test("fuseau horaire réglable : 23 h 30 UTC compte pour le lendemain à Paris", async () => {
    process.env.ANALYTICS_TIMEZONE = "Europe/Paris";
    const r = (await get(admin, `/admin/analytics?${NOVEMBER}`)).body;
    assert.equal(r.timezone, "Europe/Paris");
    const day = (key) => r.series.current.find((p) => p.period === key).revenue;
    assert.equal(day("2026-11-03"), 0);
    assert.equal(day("2026-11-04"), 2500);
    assert.equal(r.heatmap[2][0], 1); // mercredi, minuit
    assert.equal(r.heatmap[0][11], 1); // 10 h 15 UTC = 11 h 15 à Paris

    process.env.ANALYTICS_TIMEZONE = "Pas/UnFuseau";
    assert.equal((await get(admin, `/admin/analytics?${NOVEMBER}`)).body.timezone, "Africa/Abidjan");
  });

  test("regroupement automatique et par semaine", async () => {
    const quarter = (await get(admin, "/admin/analytics?from=2026-09-01&to=2026-11-30")).body;
    assert.equal(quarter.range.granularity, "week");
    assert.equal(quarter.series.current[0].period, "2026-08-31"); // lundi de la semaine du 1er septembre
    const week = (key) => quarter.series.current.find((p) => p.period === key).revenue;
    assert.equal(week("2026-11-02"), 17500); // O1 + O2
    assert.equal(week("2026-11-16"), 18500);
    assert.equal(week("2026-10-12"), 4500);

    const year = (await get(admin, "/admin/analytics?from=2026-01-01&to=2026-12-31")).body;
    assert.equal(year.range.granularity, "month");
    assert.equal(year.series.current.length, 12);
    assert.equal(year.series.current[10].revenue, 36000);
  });

  test("sans dates : les 30 derniers jours ; sans ventes : des zéros", async () => {
    await orderModel.deleteMany({}); // indépendant de la date du jour
    const r = (await get(bon, "/seller/analytics")).body;
    assert.equal(r.range.days, 30);
    assert.equal(r.range.to, dates.todayIn("Africa/Abidjan"));
    assert.equal(r.range.granularity, "day");
    assert.equal(r.series.current.length, 30);
    assert.deepEqual(r.kpis.revenue, { current: 0, previous: 0 });
    assert.equal(r.kpis.averageOrder.current, 0);
    assert.deepEqual(r.histogram, []);
    assert.deepEqual(r.customers, { buyers: 0, new: 0, returning: 0 });
    assert.deepEqual(r.fulfillment, { delivered: 0, averageHours: null });
    assert.equal(r.ratings.average, null);
  });

  test("produit supprimé : ses ventes restent comptées, sous « Produits supprimés »", async () => {
    await productModel.deleteOne({ _id: p2._id });
    const r = (await get(admin, `/admin/analytics?${NOVEMBER}`)).body;
    assert.deepEqual(
      r.categories.map((c) => [c.name, c.revenue]),
      [
        ["Chaussures", 32000],
        ["Produits supprimés", 2000],
      ]
    );
    assert.equal(r.kpis.revenue.current, 36000);
  });

  test("une commande seule : histogramme à un intervalle", async () => {
    await orderModel.deleteMany({ "payment.paidAt": { $gte: at("2026-11-03T00:00:00Z") } });
    const r = (await get(admin, `/admin/analytics?${NOVEMBER}`)).body;
    // 15 000 seul : pas de 2 000 (15 000 / 10, arrondi) → [14 000 ; 16 000[.
    assert.deepEqual(r.histogram, [{ min: 14000, max: 16000, count: 1 }]);
  });
});
