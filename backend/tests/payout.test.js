// Tests des gains et des retraits des vendeurs (phase 9) : solde calculé à
// partir des commandes, demandes de retrait, versement par Stripe Connect ou
// manuel. Base MongoDB en mémoire et faux Stripe (aucun appel réseau).
const { cookieFor, customerCookie, asRole, randomId } = require("./helpers");

process.env.STRIPE_SECRET_KEY = "sk_test_faux_pour_les_tests";
process.env.CURRENCY = "eur";
process.env.DASHBOARD_URL = "http://dashboard.test/";
process.env.PAYOUT_MIN_AMOUNT = "1000";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { Types } = require("mongoose");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const adminModel = require("../models/adminModel");
const orderModel = require("../models/orderModel");
const payoutModel = require("../models/payoutModel");
const { setStripeClient } = require("../services/payments");

before(startDb);
after(stopDb);

// Faux Stripe Connect : comptes, liens d'inscription et virements en mémoire.
// Reproduit l'idempotence (même clé → même résultat) utile aux tests.
const fakeStripe = () => {
  const accounts = new Map();
  const byKey = new Map();
  const fake = {
    calls: { create: [], retrieve: [], links: [], transfers: [] },
    transferError: null, // erreur renvoyée par Stripe au prochain virement
    accounts: {
      create: async (params, options) => {
        fake.calls.create.push({ params, options });
        if (byKey.has(options?.idempotencyKey)) return { ...byKey.get(options.idempotencyKey) };
        const account = {
          id: `acct_test_${accounts.size + 1}`,
          details_submitted: false,
          payouts_enabled: false,
          capabilities: { transfers: "inactive" },
        };
        accounts.set(account.id, account);
        byKey.set(options?.idempotencyKey, account);
        return { ...account };
      },
      retrieve: async (id) => {
        fake.calls.retrieve.push(id);
        return structuredClone(accounts.get(id));
      },
    },
    accountLinks: {
      create: async (params) => {
        fake.calls.links.push(params);
        return { url: `https://connect.stripe.test/setup/${params.account}` };
      },
    },
    transfers: {
      create: async (params, options) => {
        fake.calls.transfers.push({ params, options });
        // Laisse le temps à un second clic d'arriver pendant le virement.
        await new Promise((resolve) => setTimeout(resolve, 30));
        if (fake.transferError) throw fake.transferError;
        return { id: `tr_test_${fake.calls.transfers.length}` };
      },
    },
    // Le vendeur a terminé le formulaire Stripe : le compte peut recevoir des virements.
    complete: (id) =>
      Object.assign(accounts.get(id), {
        details_submitted: true,
        payouts_enabled: true,
        capabilities: { transfers: "active" },
      }),
  };
  return fake;
};

const ADDRESS = { fullName: "Awa Koné", phone: "+225 07 00 00 00 00", address: "Rue 12", city: "Abidjan", region: "Lagunes" };

describe("Gains et retraits des vendeurs", () => {
  let stripe;
  let ami;
  let bon;
  let admin;
  let awa;
  let customerCount = 0;

  const seller = (email, overrides = {}) =>
    sellerModel.create({
      name: "Vendeur",
      email,
      password: "hash",
      method: "manually",
      status: "active",
      shopInfo: { shopName: `Boutique ${email}` },
      shopSlug: email.split("@")[0],
      ...overrides,
    });

  // Partie d'une boutique dans une commande : sous-total, commission, statut.
  const part = (owner, subtotal, commission, status = "pending") => ({
    sellerId: owner._id,
    shopName: "Boutique",
    items: [{ productId: new Types.ObjectId(), name: "P", slug: "p", unitPrice: subtotal, quantity: 1, lineTotal: subtotal }],
    subtotal,
    shippingFee: 500,
    total: subtotal + 500,
    commission,
    status,
  });

  // Commande déjà payée (ou autre statut) écrite directement en base.
  const orderWith = async (shops, { status = "paid", currency = "eur" } = {}) => {
    customerCount += 1;
    const total = shops.reduce((t, s) => t + s.total, 0);
    return orderModel.create({
      customerId: status === "pending_payment" ? new Types.ObjectId() : awa._id,
      currency,
      commissionPercent: 10,
      shops,
      subtotal: total - 500 * shops.length,
      shippingFee: 500 * shops.length,
      total,
      shippingAddress: ADDRESS,
      status,
      expiresAt: new Date(Date.now() + 60_000),
    });
  };

  const as = (user) => ({
    get: (url) => request(app).get(`/api${url}`).set("Cookie", cookieFor(user)),
    post: (url, body) => request(app).post(`/api${url}`).set("Cookie", cookieFor(user)).send(body),
  });
  const overview = async (user) => (await as(user).get("/seller/payouts")).body;
  const askPayout = (user, amount) => as(user).post("/seller/payouts", { amount });

  beforeEach(async () => {
    await clearDb();
    stripe = fakeStripe();
    setStripeClient(stripe);
    process.env.STRIPE_SECRET_KEY = "sk_test_faux_pour_les_tests";
    ami = await seller("ami@test.com");
    bon = await seller("bon@test.com");
    admin = await adminModel.create({ name: "Admin", email: "admin@test.com", password: "x", image: "a.png" });
    awa = await customerModel.create({ name: "Awa", email: "awa@test.com", password: "x", method: "manually" });
  });

  // Ami a gagné 9 000 + 500 de livraison sur une commande livrée (commission 1 000).
  const withEarnings = () => orderWith([part(ami, 10000, 1000, "delivered")]);

  // ---------------------------------------------------------------------------
  test("accès : session obligatoire, vendeur et admin chacun sur leurs routes", async () => {
    assert.equal((await request(app).get("/api/seller/payouts")).status, 401);
    const asCustomer = await request(app).get("/api/seller/payouts").set("Cookie", customerCookie(awa));
    assert.equal(asCustomer.status, 401, "le cookie client n'ouvre pas le dashboard");
    assert.equal((await request(app).get("/api/seller/payouts").set("Cookie", asRole("admin"))).status, 403);
    assert.equal((await request(app).get("/api/admin/payouts").set("Cookie", cookieFor(ami))).status, 403);
    const id = randomId();
    for (const action of ["stripe", "manual", "reject"]) {
      const res = await as(ami).post(`/admin/payouts/${id}/${action}`, {});
      assert.equal(res.status, 403, `un vendeur ne traite pas les demandes (${action})`);
    }
    assert.equal((await as(admin).post("/admin/payouts/pas-un-id/manual", { reference: "MTN-123" })).status, 400);
    assert.equal((await as(admin).get("/admin/payouts?status=inconnu")).status, 400);
  });

  test("solde : commandes payées seulement, commission déduite, retirable après livraison", async () => {
    await orderWith([part(ami, 10000, 1000, "delivered"), part(bon, 4000, 400, "delivered")]);
    await orderWith([part(ami, 5000, 500, "shipped")]);
    await orderWith([part(ami, 7000, 700, "delivered")], { status: "cancelled" });
    await orderWith([part(ami, 3000, 300)], { status: "pending_payment" });
    await orderWith([part(ami, 9000, 900, "delivered")], { currency: "xof" });
    // Commande d'avant la phase 9, sans commission enregistrée.
    const old = await orderWith([part(ami, 2000, 0, "delivered")]);
    await orderModel.collection.updateOne({ _id: old._id }, { $unset: { "shops.$[].commission": "" } });

    const body = await overview(ami);
    assert.equal(body.currency, "eur");
    assert.equal(body.commissionPercent, 10);
    assert.equal(body.minAmount, 1000);
    assert.deepEqual(body.balance, {
      sales: 10500 + 5500 + 2500, // total payé de SES parties, livraison comprise
      commission: 1000 + 500,
      upcoming: 5500 - 500, // payée, pas encore livrée
      earned: 10500 - 1000 + 2500, // livrées
      requested: 0,
      withdrawn: 0,
      available: 9500 + 2500,
    });
    assert.deepEqual(body.stripe, { enabled: true, connected: false, ready: false });
    assert.deepEqual(body.payouts, []);
    assert.equal((await overview(bon)).balance.available, 4500 - 400, "chaque vendeur ne voit que sa part");
  });

  test("demande de retrait : montant validé, minimum, plafond du solde disponible", async () => {
    await withEarnings();
    for (const amount of ["5000", 12.5, -3, 0, null]) {
      const res = await askPayout(ami, amount);
      assert.equal(res.status, 400, `montant ${amount} refusé`);
    }
    const tooSmall = await askPayout(ami, 999);
    assert.equal(tooSmall.status, 400);
    assert.equal(tooSmall.body.minAmount, 1000);

    const tooMuch = await askPayout(ami, 9501);
    assert.equal(tooMuch.status, 409);
    assert.equal(tooMuch.body.available, 9500);

    const ok = await askPayout(ami, 6000);
    assert.equal(ok.status, 201);
    assert.equal(ok.body.payout.status, "pending");
    assert.equal(ok.body.payout.amount, 6000);
    assert.equal(ok.body.payout.sellerId, undefined, "pas de champ interne inutile");
    assert.equal(ok.body.balance.requested, 6000);
    assert.equal(ok.body.balance.available, 3500);

    const second = await askPayout(ami, 1000);
    assert.equal(second.status, 409, "une seule demande en attente à la fois");
    assert.equal((await overview(ami)).payouts.length, 1);
  });

  test("deux demandes envoyées en même temps : une seule est enregistrée", async () => {
    await withEarnings();
    const results = await Promise.all([askPayout(ami, 9000), askPayout(ami, 9000), askPayout(ami, 9000)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
    assert.equal(await payoutModel.countDocuments({ sellerId: ami._id }), 1);
  });

  test("admin : liste des demandes en attente, de la plus ancienne à la plus récente", async () => {
    await withEarnings();
    await orderWith([part(bon, 3000, 300, "delivered")]);
    await askPayout(bon, 2000);
    await askPayout(ami, 5000);

    const res = await as(admin).get("/admin/payouts?status=pending");
    assert.equal(res.status, 200);
    assert.equal(res.body.totalPayout, 2);
    assert.equal(res.body.stripeEnabled, true);
    assert.deepEqual(res.body.payouts.map((p) => p.amount), [2000, 5000]);
    const [first] = res.body.payouts;
    assert.deepEqual(first.seller, {
      _id: String(bon._id),
      name: "Vendeur",
      email: "bon@test.com",
      shopName: "Boutique bon@test.com",
      stripeReady: false,
    });
    assert.equal(first.lockedAt, undefined);
    assert.equal(JSON.stringify(res.body).includes("acct_"), false);
  });

  test("paiement manuel : référence obligatoire, demande versée, solde mis à jour, pas deux fois", async () => {
    await withEarnings();
    const { body } = await askPayout(ami, 6000);
    const id = body.payout._id;

    assert.equal((await as(admin).post(`/admin/payouts/${id}/manual`, { reference: " a " })).status, 400);
    const paid = await as(admin).post(`/admin/payouts/${id}/manual`, { reference: "  Wave TX-778899  " });
    assert.equal(paid.status, 200);
    assert.equal(paid.body.payout.status, "paid");
    assert.equal(paid.body.payout.method, "manual");
    assert.equal(paid.body.payout.reference, "Wave TX-778899");
    assert.equal(String(paid.body.payout.processedBy), String(admin._id));
    assert.equal(stripe.calls.transfers.length, 0, "aucun virement Stripe");

    const again = await as(admin).post(`/admin/payouts/${id}/manual`, { reference: "Wave TX-778899" });
    assert.equal(again.status, 409);
    assert.match(again.body.error, /déjà été versée/);
    assert.equal((await as(admin).post(`/admin/payouts/${id}/reject`, { reason: "Trop tard pour refuser" })).status, 409);
    assert.equal((await as(admin).post(`/admin/payouts/${randomId()}/manual`, { reference: "Wave 1" })).status, 404);

    const { balance, payouts } = await overview(ami);
    assert.equal(balance.withdrawn, 6000);
    assert.equal(balance.available, 3500);
    assert.equal(payouts[0].reference, "Wave TX-778899");

    // La demande versée ne bloque plus : une nouvelle demande est possible.
    assert.equal((await askPayout(ami, 3500)).status, 201);
  });

  test("refus : motif obligatoire, le montant redevient disponible", async () => {
    await withEarnings();
    const { body } = await askPayout(ami, 9500);
    const id = body.payout._id;
    assert.equal((await as(admin).post(`/admin/payouts/${id}/reject`, { reason: "non" })).status, 400);

    const res = await as(admin).post(`/admin/payouts/${id}/reject`, { reason: "Coordonnées de paiement à vérifier" });
    assert.equal(res.status, 200);
    assert.equal(res.body.payout.status, "rejected");

    const after = await overview(ami);
    assert.equal(after.balance.available, 9500);
    assert.equal(after.payouts[0].rejectReason, "Coordonnées de paiement à vérifier");
    assert.equal((await askPayout(ami, 9500)).status, 201);
  });

  test("Stripe Connect : un seul compte créé, retour vers le dashboard, identifiant jamais renvoyé", async () => {
    const first = await as(ami).post("/seller/payouts/stripe/onboarding");
    assert.equal(first.status, 200);
    assert.equal(first.body.url, "https://connect.stripe.test/setup/acct_test_1");
    const [{ params, options }] = stripe.calls.create;
    assert.equal(params.type, "express");
    assert.equal(params.email, "ami@test.com");
    assert.deepEqual(params.capabilities, { transfers: { requested: true } });
    assert.equal(options.idempotencyKey, `seller-account-${ami._id}`);
    assert.deepEqual(stripe.calls.links[0], {
      account: "acct_test_1",
      type: "account_onboarding",
      refresh_url: "http://dashboard.test/seller/dashboard/payments?stripe=refresh",
      return_url: "http://dashboard.test/seller/dashboard/payments?stripe=return",
    });

    // Reprise du formulaire : même compte, pas de nouveau compte chez Stripe.
    const again = await as(ami).post("/seller/payouts/stripe/onboarding");
    assert.equal(again.body.url, first.body.url);
    assert.equal(stripe.calls.create.length, 1);

    const body = await overview(ami);
    assert.deepEqual(body.stripe, { enabled: true, connected: true, ready: false });
    assert.equal(JSON.stringify(body).includes("acct_"), false);
    const details = await as(admin).get(`/admin/seller/${ami._id}`);
    assert.equal(JSON.stringify(details.body).includes("acct_"), false, "pas dans la fiche admin non plus");
  });

  test("Stripe Connect : deux clics simultanés ne créent qu'un compte", async () => {
    const results = await Promise.all([
      as(ami).post("/seller/payouts/stripe/onboarding"),
      as(ami).post("/seller/payouts/stripe/onboarding"),
    ]);
    assert.deepEqual(results.map((r) => r.status), [200, 200]);
    assert.equal(new Set(results.map((r) => r.body.url)).size, 1);
    const saved = await sellerModel.findById(ami._id).select("+stripeAccountId").lean();
    assert.equal(saved.stripeAccountId, "acct_test_1");
  });

  test("retour du formulaire : l'état est relu chez Stripe, jamais déclaré par le navigateur", async () => {
    const none = await as(ami).post("/seller/payouts/stripe/refresh", { ready: true });
    assert.deepEqual(none.body.stripe, { enabled: true, connected: false, ready: false, detailsSubmitted: false });

    await as(ami).post("/seller/payouts/stripe/onboarding");
    const pending = await as(ami).post("/seller/payouts/stripe/refresh", { ready: true });
    assert.equal(pending.status, 200);
    assert.equal(pending.body.stripe.ready, false);
    assert.equal((await sellerModel.findById(ami._id).lean()).payment, "inactive");

    stripe.complete("acct_test_1");
    const ready = await as(ami).post("/seller/payouts/stripe/refresh");
    assert.deepEqual(ready.body.stripe, { enabled: true, connected: true, ready: true, detailsSubmitted: true });
    assert.equal((await sellerModel.findById(ami._id).lean()).payment, "active");
  });

  test("Stripe non configuré : inscription et virement → 503, le paiement manuel reste possible", async () => {
    await withEarnings();
    const { body } = await askPayout(ami, 5000);
    delete process.env.STRIPE_SECRET_KEY;
    try {
      assert.equal((await as(ami).post("/seller/payouts/stripe/onboarding")).status, 503);
      assert.equal((await as(admin).post(`/admin/payouts/${body.payout._id}/stripe`)).status, 503);
      assert.equal((await overview(ami)).stripe.enabled, false);
      const manual = await as(admin).post(`/admin/payouts/${body.payout._id}/manual`, { reference: "Orange OM-42" });
      assert.equal(manual.status, 200);
    } finally {
      process.env.STRIPE_SECRET_KEY = "sk_test_faux_pour_les_tests";
    }
  });

  test("virement Stripe : refusé si le vendeur n'a pas de compte prêt, la demande reste à traiter", async () => {
    await withEarnings();
    const { body } = await askPayout(ami, 5000);
    const id = body.payout._id;

    const noAccount = await as(admin).post(`/admin/payouts/${id}/stripe`);
    assert.equal(noAccount.status, 409);
    assert.match(noAccount.body.error, /manuellement/);

    await as(ami).post("/seller/payouts/stripe/onboarding");
    const notReady = await as(admin).post(`/admin/payouts/${id}/stripe`);
    assert.equal(notReady.status, 409);
    assert.match(notReady.body.error, /pas encore prêt/);

    assert.equal(stripe.calls.transfers.length, 0);
    const payout = await payoutModel.findById(id).lean();
    assert.equal(payout.status, "pending");
    assert.equal(payout.lockedAt, undefined, "verrou levé : la demande peut être traitée autrement");
  });

  test("virement Stripe : montant, devise et compte exacts, une seule fois même avec deux clics", async () => {
    await withEarnings();
    await as(ami).post("/seller/payouts/stripe/onboarding");
    stripe.complete("acct_test_1");
    const { body } = await askPayout(ami, 7000);
    const id = body.payout._id;

    const results = await Promise.all([
      as(admin).post(`/admin/payouts/${id}/stripe`),
      as(admin).post(`/admin/payouts/${id}/stripe`),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    assert.equal(stripe.calls.transfers.length, 1, "un seul virement");

    const [{ params, options }] = stripe.calls.transfers;
    assert.equal(params.amount, 7000);
    assert.equal(params.currency, "eur");
    assert.equal(params.destination, "acct_test_1");
    assert.equal(params.metadata.payoutId, id);
    assert.equal(options.idempotencyKey, `payout-${id}`);

    const saved = await payoutModel.findById(id).lean();
    assert.equal(saved.status, "paid");
    assert.equal(saved.method, "stripe");
    assert.equal(saved.stripeTransferId, "tr_test_1");
    assert.equal((await overview(ami)).balance.withdrawn, 7000);
    assert.equal((await as(admin).post(`/admin/payouts/${id}/manual`, { reference: "double" })).status, 409);
  });

  test("virement Stripe refusé par Stripe : 502 avec le motif, la demande reste à traiter", async () => {
    await withEarnings();
    await as(ami).post("/seller/payouts/stripe/onboarding");
    stripe.complete("acct_test_1");
    const { body } = await askPayout(ami, 7000);
    const id = body.payout._id;

    stripe.transferError = Object.assign(new Error("Insufficient funds in Stripe account."), {
      type: "StripeInvalidRequestError",
    });
    const refused = await as(admin).post(`/admin/payouts/${id}/stripe`);
    assert.equal(refused.status, 502);
    assert.match(refused.body.error, /Insufficient funds/);
    const failed = await payoutModel.findById(id).lean();
    assert.equal(failed.status, "pending");
    assert.equal(failed.lockedAt, undefined);
    assert.equal(failed.failureMessage, "Insufficient funds in Stripe account.");
    const list = await as(admin).get("/admin/payouts?status=pending");
    assert.equal(list.body.payouts[0].failureMessage, "Insufficient funds in Stripe account.");

    // Panne réseau (pas une réponse de Stripe) : message générique.
    stripe.transferError = new Error("socket hang up");
    const down = await as(admin).post(`/admin/payouts/${id}/stripe`);
    assert.equal(down.status, 502);
    assert.doesNotMatch(down.body.error, /socket/);

    // Nouvel essai réussi : même clé d'idempotence, le message d'échec disparaît.
    stripe.transferError = null;
    const ok = await as(admin).post(`/admin/payouts/${id}/stripe`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.payout.failureMessage, undefined);
    assert.ok(stripe.calls.transfers.every((call) => call.options.idempotencyKey === `payout-${id}`));
  });

  test("verrou oublié (serveur arrêté pendant un virement) : repris après quelques minutes", async () => {
    await withEarnings();
    const { body } = await askPayout(ami, 5000);
    const id = body.payout._id;
    await payoutModel.updateOne({ _id: id }, { $set: { lockedAt: new Date() } });
    const locked = await as(admin).post(`/admin/payouts/${id}/manual`, { reference: "Wave 9" });
    assert.equal(locked.status, 409);
    assert.match(locked.body.error, /déjà en cours/);

    await payoutModel.updateOne({ _id: id }, { $set: { lockedAt: new Date(Date.now() - 6 * 60_000) } });
    assert.equal((await as(admin).post(`/admin/payouts/${id}/manual`, { reference: "Wave 9" })).status, 200);
  });

  test("commande du vendeur : commission et gain affichés", async () => {
    const order = await orderWith([part(ami, 10000, 1000, "delivered"), part(bon, 4000, 400)]);
    const res = await as(ami).get(`/seller/orders/${order._id}`);
    assert.equal(res.status, 200);
    const shop = res.body.order ?? res.body;
    assert.equal(shop.commission, 1000);
    assert.equal(shop.earning, 9500);
  });
});
