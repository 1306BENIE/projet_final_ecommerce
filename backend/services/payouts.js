const { Types } = require("mongoose");
const orderModel = require("../models/orderModel");
const sellerModel = require("../models/sellerModel");
const payoutModel = require("../models/payoutModel");
const HttpError = require("../utiles/httpError");
const { stripe, isPaymentConfigured } = require("./payments");
const { currency, dashboardUrl, commissionPercent, payoutMinAmount } = require("../utiles/shopConfig");

const { PAYOUT_LIMITS } = payoutModel;

// Gains et retraits des vendeurs
// ------------------------------
// Rien n'est stocké en double : le solde est recalculé à chaque fois à partir
// des commandes PAYÉES (part de la boutique moins la commission figée à
// l'achat) et des demandes de retrait.
//   - en attente de livraison : commandes payées pas encore livrées ;
//   - gagné : commandes livrées ;
//   - disponible = gagné - retraits versés - demande en attente.
// Seule la devise actuelle (CURRENCY) est comptée.
//
// Versement d'une demande, au choix de l'admin :
//   - virement Stripe Connect vers le compte Express du vendeur ;
//   - paiement fait hors application (mobile money, banque) : l'admin saisit
//     la référence de la transaction.

const STRIPE_UNAVAILABLE = "Stripe est momentanément indisponible, réessayez dans quelques instants";
const STRIPE_DISABLED = "Les virements Stripe ne sont pas configurés sur ce serveur";

const objectId = (id) => new Types.ObjectId(String(id));

// --- Solde -----------------------------------------------------------------

const earningsOf = async (sellerId) => {
  const id = objectId(sellerId);
  const [row] = await orderModel.aggregate([
    { $match: { status: "paid", currency: currency(), "shops.sellerId": id } },
    { $unwind: "$shops" },
    { $match: { "shops.sellerId": id } },
    {
      $project: {
        total: "$shops.total",
        commission: { $ifNull: ["$shops.commission", 0] },
        delivered: { $eq: ["$shops.status", "delivered"] },
      },
    },
    { $addFields: { net: { $subtract: ["$total", "$commission"] } } },
    {
      $group: {
        _id: null,
        sales: { $sum: "$total" },
        commission: { $sum: "$commission" },
        earned: { $sum: { $cond: ["$delivered", "$net", 0] } },
        upcoming: { $sum: { $cond: ["$delivered", 0, "$net"] } },
      },
    },
  ]);
  return row || { sales: 0, commission: 0, earned: 0, upcoming: 0 };
};

const payoutTotalsOf = async (sellerId) => {
  const rows = await payoutModel.aggregate([
    { $match: { sellerId: objectId(sellerId), currency: currency(), status: { $in: ["pending", "paid"] } } },
    { $group: { _id: "$status", amount: { $sum: "$amount" } } },
  ]);
  const by = Object.fromEntries(rows.map((row) => [row._id, row.amount]));
  return { requested: by.pending || 0, withdrawn: by.paid || 0 };
};

// { sales, commission, upcoming, earned, requested, withdrawn, available }
const balanceOf = async (sellerId) => {
  const [earnings, payouts] = await Promise.all([earningsOf(sellerId), payoutTotalsOf(sellerId)]);
  const { sales, commission, earned, upcoming } = earnings;
  const available = Math.max(0, earned - payouts.withdrawn - payouts.requested);
  return { sales, commission, upcoming, earned, ...payouts, available };
};

// --- Stripe Connect ----------------------------------------------------------

// Un compte peut recevoir des virements quand Stripe l'a vérifié.
const isAccountReady = (account) =>
  Boolean(account?.payouts_enabled) && account?.capabilities?.transfers === "active";

const loadSellerAccount = async (sellerId) => {
  const seller = await sellerModel.findById(sellerId).select("+stripeAccountId email payment").lean();
  if (!seller) throw new HttpError(401, "Session expirée, veuillez vous reconnecter");
  return seller;
};

// État du compte de versement tel que connu en base (sans appel à Stripe).
const stripeStatus = (seller) => ({
  enabled: isPaymentConfigured(),
  connected: Boolean(seller.stripeAccountId),
  ready: Boolean(seller.stripeAccountId) && seller.payment === "active",
});

// Relit le compte chez Stripe et enregistre s'il peut recevoir des virements.
const refreshAccount = async (sellerId, accountId) => {
  const account = await stripe().accounts.retrieve(accountId);
  const ready = isAccountReady(account);
  await sellerModel.updateOne({ _id: sellerId }, { $set: { payment: ready ? "active" : "inactive" } });
  return { ready, detailsSubmitted: Boolean(account.details_submitted) };
};

const callStripe = async (action) => {
  try {
    return await action();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error("Stripe Connect :", error.message);
    throw new HttpError(503, STRIPE_UNAVAILABLE);
  }
};

// Ouvre (ou reprend) le formulaire Stripe où le vendeur renseigne son identité
// et son compte bancaire. Renvoie l'adresse du formulaire, valable quelques minutes.
const startOnboarding = async (sellerId) => {
  if (!isPaymentConfigured()) throw new HttpError(503, STRIPE_DISABLED);
  const seller = await loadSellerAccount(sellerId);

  return callStripe(async () => {
    let accountId = seller.stripeAccountId;
    if (!accountId) {
      // Clé d'idempotence : un double clic ne crée pas deux comptes chez Stripe.
      const account = await stripe().accounts.create(
        {
          type: "express",
          email: seller.email,
          capabilities: { transfers: { requested: true } },
          metadata: { sellerId: String(seller._id) },
        },
        { idempotencyKey: `seller-account-${seller._id}` }
      );
      // Enregistré seulement s'il n'y en a pas déjà un (deux onglets en même temps).
      const saved = await sellerModel.findOneAndUpdate(
        { _id: seller._id, stripeAccountId: { $exists: false } },
        { $set: { stripeAccountId: account.id } }
      );
      accountId = saved ? account.id : (await loadSellerAccount(sellerId)).stripeAccountId;
    }

    const back = `${dashboardUrl()}/seller/dashboard/payments`;
    const link = await stripe().accountLinks.create({
      account: accountId,
      type: "account_onboarding",
      refresh_url: `${back}?stripe=refresh`,
      return_url: `${back}?stripe=return`,
    });
    return { url: link.url };
  });
};

// Au retour du formulaire (ou sur demande) : relit le compte chez Stripe.
const syncAccount = async (sellerId) => {
  const seller = await loadSellerAccount(sellerId);
  if (!seller.stripeAccountId) return { ...stripeStatus(seller), detailsSubmitted: false };
  if (!isPaymentConfigured()) throw new HttpError(503, STRIPE_DISABLED);
  const { ready, detailsSubmitted } = await callStripe(() => refreshAccount(seller._id, seller.stripeAccountId));
  return { enabled: true, connected: true, ready, detailsSubmitted };
};

// --- Côté vendeur -------------------------------------------------------------

const PUBLIC_FIELDS = "amount currency status method reference rejectReason createdAt processedAt";

// Page « Paiements » du vendeur : solde, compte de versement, historique.
const sellerOverview = async (sellerId, { page, parPage }) => {
  const seller = await loadSellerAccount(sellerId);
  const filter = { sellerId: seller._id };
  const [balance, payouts, totalPayout] = await Promise.all([
    balanceOf(seller._id),
    payoutModel
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * parPage)
      .limit(parPage)
      .select(PUBLIC_FIELDS)
      .lean(),
    payoutModel.countDocuments(filter),
  ]);
  return {
    currency: currency(),
    commissionPercent: commissionPercent(),
    minAmount: payoutMinAmount(),
    balance,
    stripe: stripeStatus(seller),
    payouts,
    totalPayout,
  };
};

const requestPayout = async (sellerId, amount) => {
  const seller = await loadSellerAccount(sellerId);
  const minimum = payoutMinAmount();
  if (amount < minimum) throw new HttpError(400, "Le montant demandé est inférieur au minimum de retrait", { minAmount: minimum });

  if (await payoutModel.exists({ sellerId: seller._id, status: "pending" })) {
    throw new HttpError(409, "Vous avez déjà une demande de retrait en attente");
  }
  const { available } = await balanceOf(seller._id);
  if (amount > available) {
    throw new HttpError(409, "Le montant demandé dépasse votre solde disponible", { available });
  }

  try {
    const payout = await payoutModel.create({ sellerId: seller._id, amount, currency: currency() });
    return payoutModel.findById(payout._id).select(PUBLIC_FIELDS).lean();
  } catch (error) {
    // Deux demandes simultanées : l'index unique n'en laisse passer qu'une.
    if (error.code === 11000) throw new HttpError(409, "Vous avez déjà une demande de retrait en attente");
    throw error;
  }
};

// --- Côté admin ---------------------------------------------------------------

const NOT_FOUND = "Demande de retrait introuvable";

const lockExpired = () => new Date(Date.now() - PAYOUT_LIMITS.LOCK_MINUTES * 60_000);
// Demande encore à traiter et libre (aucun virement Stripe en cours dessus).
const openFilter = (id) => ({
  _id: id,
  status: "pending",
  $or: [{ lockedAt: null }, { lockedAt: { $lt: lockExpired() } }],
});

// Explique pourquoi une demande n'a pas pu être prise.
const explainClosed = async (id) => {
  const payout = await payoutModel.findById(id).select("status").lean();
  if (!payout) throw new HttpError(404, NOT_FOUND);
  if (payout.status === "pending") throw new HttpError(409, "Un virement est déjà en cours pour cette demande");
  throw new HttpError(409, payout.status === "paid" ? "Cette demande a déjà été versée" : "Cette demande a déjà été refusée");
};

// Clôture une demande libre (paiement manuel ou refus), en une seule écriture.
const closePayout = async (id, adminId, fields) => {
  const payout = await payoutModel
    .findOneAndUpdate(
      openFilter(id),
      { $set: { ...fields, processedAt: new Date(), processedBy: adminId }, $unset: { lockedAt: 1, failureMessage: 1 } },
      { new: true }
    )
    .lean();
  if (!payout) await explainClosed(id);
  return payout;
};

const payManually = (id, adminId, reference) => closePayout(id, adminId, { status: "paid", method: "manual", reference });

const rejectPayout = (id, adminId, reason) => closePayout(id, adminId, { status: "rejected", rejectReason: reason });

const release = (id, failureMessage) =>
  payoutModel.updateOne({ _id: id }, { $unset: { lockedAt: 1 }, ...(failureMessage && { $set: { failureMessage } }) });

// Virement Stripe Connect. La demande est d'abord VERROUILLÉE (un seul virement
// à la fois), puis le virement est créé avec une clé d'idempotence liée à la
// demande : même rejoué après une coupure, Stripe ne vire qu'une fois.
const payWithStripe = async (id, adminId) => {
  if (!isPaymentConfigured()) throw new HttpError(503, STRIPE_DISABLED);
  const payout = await payoutModel.findOneAndUpdate(openFilter(id), { $set: { lockedAt: new Date() } }, { new: true }).lean();
  if (!payout) await explainClosed(id);

  let transfer;
  try {
    const seller = await sellerModel.findById(payout.sellerId).select("+stripeAccountId").lean();
    if (!seller?.stripeAccountId) {
      throw new HttpError(409, "Ce vendeur n'a pas de compte Stripe : versez-lui le montant manuellement");
    }
    const { ready } = await callStripe(() => refreshAccount(seller._id, seller.stripeAccountId));
    if (!ready) {
      throw new HttpError(409, "Le compte Stripe de ce vendeur n'est pas encore prêt à recevoir des virements");
    }
    transfer = await stripe().transfers.create(
      {
        amount: payout.amount,
        currency: payout.currency,
        destination: seller.stripeAccountId,
        transfer_group: `payout_${payout._id}`,
        metadata: { payoutId: String(payout._id), sellerId: String(seller._id) },
      },
      { idempotencyKey: `payout-${payout._id}` }
    );
  } catch (error) {
    if (error instanceof HttpError) {
      await release(payout._id);
      throw error;
    }
    // Refus de Stripe (solde de la plateforme insuffisant, compte restreint...) :
    // le message de Stripe est gardé pour l'admin, la demande reste à traiter.
    console.error("Stripe Connect : virement refusé :", error.message);
    const message = error.type ? error.message : STRIPE_UNAVAILABLE;
    await release(payout._id, message);
    throw new HttpError(502, `Virement Stripe impossible : ${message}`);
  }

  return payoutModel
    .findOneAndUpdate(
      { _id: payout._id, status: "pending" },
      {
        $set: { status: "paid", method: "stripe", stripeTransferId: transfer.id, processedAt: new Date(), processedBy: adminId },
        $unset: { lockedAt: 1, failureMessage: 1 },
      },
      { new: true }
    )
    .lean();
};

// Liste de l'admin : demandes en attente de la plus ancienne à la plus récente
// (premier arrivé, premier servi), les autres de la plus récente à la plus ancienne.
const adminList = async ({ status, page, parPage }) => {
  const filter = status ? { status } : {};
  const sort = status === "pending" ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const [rows, totalPayout] = await Promise.all([
    payoutModel
      .find(filter)
      .sort(sort)
      .skip((page - 1) * parPage)
      .limit(parPage)
      .select("-lockedAt -__v")
      .populate("sellerId", "+stripeAccountId name email payment shopInfo.shopName")
      .populate("processedBy", "name")
      .lean(),
    payoutModel.countDocuments(filter),
  ]);
  const payouts = rows.map(({ sellerId: seller, ...payout }) => ({
    ...payout,
    seller: seller && {
      _id: seller._id,
      name: seller.name,
      email: seller.email,
      shopName: seller.shopInfo?.shopName || "",
      stripeReady: Boolean(seller.stripeAccountId) && seller.payment === "active",
    },
  }));
  return { payouts, totalPayout, stripeEnabled: isPaymentConfigured() };
};

module.exports = {
  balanceOf,
  isAccountReady,
  startOnboarding,
  syncAccount,
  sellerOverview,
  requestPayout,
  payManually,
  rejectPayout,
  payWithStripe,
  adminList,
};
