// Tests des commandes et du paiement (Stripe Checkout) avec une base MongoDB
// en mémoire et un faux Stripe (aucun appel réseau, aucune vraie clé).
// La signature du webhook, elle, est calculée avec la vraie librairie stripe.
const { customerCookie, cookieFor, asRole } = require("./helpers");

process.env.STRIPE_SECRET_KEY = "sk_test_faux_pour_les_tests";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_faux_pour_les_tests";
process.env.CURRENCY = "eur";
process.env.SHIPPING_FEE_PER_SHOP = "500";
process.env.SHOP_URL = "http://boutique.test";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const Stripe = require("stripe");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const categoryModel = require("../models/categoryModel");
const productModel = require("../models/productModel");
const cartItemModel = require("../models/cartItemModel");
const orderModel = require("../models/orderModel");
const { setStripeClient } = require("../services/payments");
const { expireStaleOrders } = require("../services/orders");

before(startDb);
after(stopDb);

// Faux Stripe : garde les sessions en mémoire et reproduit les règles utiles
// (on ne peut pas expirer une session payée ou déjà expirée).
const fakeStripe = () => {
  const sessions = new Map();
  let n = 0;
  const copy = (id) => ({ ...sessions.get(id) });
  const fake = {
    calls: { create: [], expire: [], retrieve: [] },
    down: false, // Stripe injoignable
    checkout: {
      sessions: {
        create: async (params, options) => {
          fake.calls.create.push({ params, options });
          if (fake.down) throw new Error("Stripe injoignable");
          n += 1;
          const id = `cs_test_${n}`;
          sessions.set(id, {
            id,
            url: `https://checkout.stripe.test/${id}`,
            status: "open",
            payment_status: "unpaid",
            amount_total: params.line_items.reduce((t, l) => t + l.price_data.unit_amount * l.quantity, 0),
            currency: params.line_items[0].price_data.currency,
            metadata: params.metadata,
            client_reference_id: params.client_reference_id,
            payment_intent: null,
          });
          return copy(id);
        },
        retrieve: async (id) => {
          fake.calls.retrieve.push(id);
          if (fake.down || !sessions.has(id)) throw new Error("Stripe : session introuvable");
          return copy(id);
        },
        expire: async (id) => {
          fake.calls.expire.push(id);
          if (fake.down || sessions.get(id)?.status !== "open") throw new Error("Stripe : expiration refusée");
          sessions.get(id).status = "expired";
          return copy(id);
        },
      },
    },
    // Le client paie sur la page Stripe.
    pay: (id) => {
      Object.assign(sessions.get(id), { status: "complete", payment_status: "paid", payment_intent: `pi_${id}` });
      return copy(id);
    },
    session: copy,
  };
  return fake;
};

// Appel du webhook signé comme le ferait Stripe.
const sendWebhook = (event, secret = process.env.STRIPE_WEBHOOK_SECRET) => {
  const payload = JSON.stringify(event);
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  return request(app)
    .post("/api/payments/webhook")
    .set("Content-Type", "application/json")
    .set("Stripe-Signature", signature)
    .send(payload);
};
const event = (type, session) => ({ id: `evt_${Math.random()}`, type, data: { object: session } });

const ADDRESS = {
  fullName: "Awa Koné",
  phone: "+225 07 00 00 00 00",
  address: "Rue des Jardins, villa 12",
  city: "Abidjan",
  region: "Lagunes",
};

describe("Commandes et paiement", () => {
  let stripe;
  let awa;
  let bob;
  let shop;
  let otherShop;
  let category;
  let counter = 0;

  const activeWithShop = (email, shopName) =>
    sellerModel.create({
      name: "Vendeur",
      email,
      password: "hash",
      method: "manually",
      status: "active",
      shopInfo: { shopName, region: "Lagunes", city: "Abidjan", commune: "Cocody" },
      shopSlug: shopName.toLowerCase().replace(/\s+/g, "-"),
    });

  const product = (owner, overrides = {}) => {
    counter += 1;
    return productModel.create({
      sellerId: owner._id,
      categoryId: category._id,
      name: `Produit ${counter}`,
      slug: `produit-${counter}-abcdef${String(counter).padStart(2, "0")}`,
      brand: "Marque",
      price: 10000,
      discount: 0,
      stock: 5,
      description: "Description du produit.",
      images: [{ url: `https://res.cloudinary.com/test/p${counter}.png`, publicId: `products/p${counter}` }],
      ...overrides,
    });
  };

  const as = (customer) => ({
    get: (url) => request(app).get(`/api${url}`).set("Cookie", customerCookie(customer)),
    post: (url, body) => request(app).post(`/api${url}`).set("Cookie", customerCookie(customer)).send(body),
  });
  const inCart = (customer, p, quantity = 1) => cartItemModel.create({ customerId: customer._id, productId: p._id, quantity });
  const order = (customer, shippingAddress = ADDRESS) => as(customer).post("/customer/orders", { shippingAddress });
  const stockOf = async (p) => (await productModel.findById(p._id).lean()).stock;

  beforeEach(async () => {
    await clearDb();
    stripe = fakeStripe();
    setStripeClient(stripe);
    process.env.STRIPE_SECRET_KEY = "sk_test_faux_pour_les_tests";
    category = await categoryModel.create({ name: "Chaussures", slug: "chaussures", image: "https://x/c.png" });
    shop = await activeWithShop("shop@test.com", "Chez Ami");
    otherShop = await activeWithShop("other@test.com", "Bon Prix");
    [awa, bob] = await customerModel.create([
      { name: "Awa", email: "awa@test.com", password: "x", method: "manually" },
      { name: "Bob", email: "bob@test.com", password: "x", method: "manually" },
    ]);
  });

  // ---------------------------------------------------------------------------
  test("sans session client → 401 ; une session vendeur n'ouvre pas les routes client", async () => {
    const id = "64b000000000000000000001";
    for (const [method, url] of [
      ["get", "/api/customer/checkout"],
      ["post", "/api/customer/orders"],
      ["get", "/api/customer/orders"],
      ["get", `/api/customer/orders/${id}`],
      ["post", `/api/customer/orders/${id}/cancel`],
    ]) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
      assert.equal((await request(app)[method](url).set("Cookie", cookieFor(shop))).status, 401, `${method} ${url}`);
    }
  });

  test("aperçu : montants calculés par le serveur, livraison par boutique", async () => {
    await inCart(awa, await product(shop, { price: 10000, discount: 10 }), 2); // 2 × 90,00
    await inCart(awa, await product(otherShop, { price: 2500 }), 1);
    const res = await as(awa).get("/customer/checkout");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.summary, {
      currency: "eur",
      itemCount: 3,
      subtotal: 18000 + 2500,
      shippingFeePerShop: 500,
      shippingFee: 1000,
      total: 20500 + 1000,
    });
    assert.equal(res.body.cart.shops.length, 2);
    assert.equal(res.body.lastAddress, null);
    assert.equal(res.body.pendingOrder, null);
    assert.equal(res.body.paymentsEnabled, true);
  });

  test("création : adresse invalide → 400 ; panier vide ou à corriger → 409", async () => {
    const p = await product(shop, { stock: 1 });
    assert.equal((await order(awa, { ...ADDRESS, phone: "abc" })).status, 400);
    assert.equal((await order(awa, { ...ADDRESS, city: "" })).status, 400);
    assert.equal((await as(awa).post("/customer/orders", {})).status, 400);

    const empty = await order(awa);
    assert.equal(empty.status, 409);
    assert.match(empty.body.error, /vide/);

    await inCart(awa, p, 3); // plus que le stock
    const blocked = await order(awa);
    assert.equal(blocked.status, 409);
    assert.equal(await orderModel.countDocuments(), 0);
    assert.equal(stripe.calls.create.length, 0);
  });

  test("paiement non configuré → 503, rien n'est créé", async () => {
    delete process.env.STRIPE_SECRET_KEY;
    await inCart(awa, await product(shop));
    const res = await order(awa);
    assert.equal(res.status, 503);
    assert.equal(await orderModel.countDocuments(), 0);
    const preview = await as(awa).get("/customer/checkout");
    assert.equal(preview.body.paymentsEnabled, false);
  });

  test("création : commande figée, stock réservé, page Stripe au bon montant", async () => {
    const shoes = await product(shop, { price: 10000, discount: 10, stock: 5 });
    const cap = await product(otherShop, { price: 2500, stock: 3 });
    await inCart(awa, shoes, 2);
    await inCart(awa, cap, 1);

    const res = await order(awa);
    assert.equal(res.status, 201);
    const { order: created, checkoutUrl } = res.body;
    assert.match(checkoutUrl, /^https:\/\/checkout\.stripe\.test\//);
    assert.equal(created.status, "pending_payment");
    assert.equal(created.total, 18000 + 2500 + 1000);
    assert.equal(created.shops.length, 2);
    assert.equal(created.shops[0].items[0].unitPrice, 9000, "prix remisé, calculé par le serveur");
    assert.deepEqual(created.shippingAddress, ADDRESS);
    assert.equal(created.checkoutUrl, checkoutUrl);
    assert.equal(created.payment, undefined, "aucun identifiant Stripe interne renvoyé");

    // Stock réservé immédiatement ; le panier reste intact tant que ce n'est pas payé.
    assert.equal(await stockOf(shoes), 3);
    assert.equal(await stockOf(cap), 2);
    assert.equal(await cartItemModel.countDocuments({ customerId: awa._id }), 2);

    const [{ params, options }] = stripe.calls.create;
    const lineTotal = params.line_items.reduce((t, l) => t + l.price_data.unit_amount * l.quantity, 0);
    assert.equal(lineTotal, created.total, "lignes Stripe = total de la commande (livraison comprise)");
    assert.equal(params.line_items.length, 4, "2 produits + 2 lignes de livraison");
    assert.equal(params.metadata.orderId, created._id);
    assert.equal(params.client_reference_id, created._id);
    assert.equal(params.customer_email, "awa@test.com");
    assert.equal(params.success_url, `http://boutique.test/account/orders/${created._id}?paiement=ok`);
    assert.equal(options.idempotencyKey, `order-${created._id}`);
    const minutes = (params.expires_at * 1000 - Date.now()) / 60_000;
    assert.ok(minutes > 30 && minutes <= 31, "Stripe exige au moins 30 minutes");
  });

  test("commission de la plateforme figée par boutique au taux du moment, jamais montrée au client", async () => {
    const shoes = await product(shop, { price: 10000, discount: 10 });
    const cap = await product(otherShop, { price: 2499 });
    await inCart(awa, shoes, 2);
    await inCart(awa, cap, 1);

    process.env.PLATFORM_COMMISSION_PERCENT = "7.5";
    let res;
    try {
      res = await order(awa);
    } finally {
      delete process.env.PLATFORM_COMMISSION_PERCENT;
    }
    assert.equal(res.status, 201);
    assert.equal(res.body.order.shops[0].commission, undefined, "le client ne voit pas la commission");

    const saved = await orderModel.findById(res.body.order._id).lean();
    assert.equal(saved.commissionPercent, 7.5);
    // Sur le sous-total seulement (pas la livraison), arrondi à l'unité : 18000 → 1350 ; 2499 → 187.
    assert.deepEqual(saved.shops.map((s) => s.commission), [1350, 187]);

    // Taux par défaut : 10 % (le panier est toujours là, la commande n'est pas payée).
    await orderModel.deleteMany({});
    const again = await order(awa);
    assert.equal(again.status, 201);
    const second = await orderModel.findById(again.body.order._id).lean();
    assert.equal(second.commissionPercent, 10);
    assert.deepEqual(second.shops.map((s) => s.commission), [1800, 250]);
  });

  test("une seule commande en attente par client : la seconde → 409 avec son identifiant", async () => {
    const p = await product(shop, { stock: 5 });
    await inCart(awa, p, 2);
    const first = await order(awa);
    const second = await order(awa);
    assert.equal(second.status, 409);
    assert.equal(second.body.orderId, first.body.order._id);
    assert.equal(await stockOf(p), 3, "stock réservé une seule fois");

    const preview = await as(awa).get("/customer/checkout");
    assert.equal(preview.body.pendingOrder._id, first.body.order._id);
    assert.deepEqual(preview.body.lastAddress, ADDRESS);
  });

  test("Stripe injoignable : 503, stock rendu, aucune commande", async () => {
    const p = await product(shop, { stock: 2 });
    await inCart(awa, p, 2);
    stripe.down = true;
    const res = await order(awa);
    assert.equal(res.status, 503);
    assert.equal(await stockOf(p), 2);
    assert.equal(await orderModel.countDocuments(), 0);
  });

  test("dernier exemplaire demandé par deux clients en même temps : un seul l'obtient", async () => {
    const last = await product(shop, { stock: 1 });
    await inCart(awa, last, 1);
    await inCart(bob, last, 1);
    const results = await Promise.all([order(awa), order(bob)]);
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal(await stockOf(last), 0, "jamais de stock négatif");
    assert.equal(await orderModel.countDocuments(), 1);
  });

  test("retour après paiement : le serveur vérifie auprès de Stripe, puis vide les articles achetés", async () => {
    const bought = await product(shop);
    await inCart(awa, bought, 1);
    const { body } = await order(awa);
    const id = body.order._id;

    // Le navigateur revient avant d'avoir payé : toujours en attente.
    assert.equal((await as(awa).get(`/customer/orders/${id}`)).body.order.status, "pending_payment");

    const later = await product(shop);
    await inCart(awa, later, 1); // ajouté après la commande : reste dans le panier
    const sessionId = (await orderModel.findById(id).lean()).payment.sessionId;
    stripe.pay(sessionId);

    const res = await as(awa).get(`/customer/orders/${id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.order.status, "paid");
    assert.ok(res.body.order.paidAt);
    assert.equal(res.body.order.checkoutUrl, undefined);
    const cart = await cartItemModel.find({ customerId: awa._id }).lean();
    assert.deepEqual(cart.map((line) => String(line.productId)), [String(later._id)]);
    const saved = await orderModel.findById(id).lean();
    assert.equal(saved.payment.paymentIntentId, `pi_${sessionId}`);
    assert.equal(saved.payment.amountReceived, saved.total);
  });

  test("webhook : signature absente, fausse ou secret non configuré → refusé", async () => {
    const payload = JSON.stringify(event("checkout.session.completed", {}));
    const unsigned = await request(app).post("/api/payments/webhook").set("Content-Type", "application/json").send(payload);
    assert.equal(unsigned.status, 400);
    assert.equal((await sendWebhook(event("checkout.session.completed", {}), "whsec_mauvais")).status, 400);

    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    delete process.env.STRIPE_WEBHOOK_SECRET;
    try {
      assert.equal((await sendWebhook(event("checkout.session.completed", {}), secret)).status, 503);
    } finally {
      process.env.STRIPE_WEBHOOK_SECRET = secret;
    }
  });

  test("webhook checkout.session.completed : commande payée, rejouer l'événement ne change rien", async () => {
    const p = await product(shop);
    await inCart(awa, p, 1);
    const { body } = await order(awa);
    const sessionId = (await orderModel.findById(body.order._id).lean()).payment.sessionId;
    const paidEvent = event("checkout.session.completed", stripe.pay(sessionId));

    assert.equal((await sendWebhook(paidEvent)).status, 200);
    const paid = await orderModel.findById(body.order._id).lean();
    assert.equal(paid.status, "paid");

    assert.equal((await sendWebhook(paidEvent)).status, 200);
    const again = await orderModel.findById(body.order._id).lean();
    assert.equal(again.payment.paidAt.getTime(), paid.payment.paidAt.getTime(), "idempotent");
    assert.equal(await stockOf(p), 4, "stock décrémenté une seule fois");
  });

  test("webhook : montant, devise ou session qui ne correspondent pas → commande NON payée", async () => {
    await inCart(awa, await product(shop), 1);
    const { body } = await order(awa);
    const sessionId = (await orderModel.findById(body.order._id).lean()).payment.sessionId;
    const session = stripe.pay(sessionId);

    for (const forged of [
      { ...session, amount_total: 1 },
      { ...session, currency: "usd" },
      { ...session, id: "cs_test_autre" },
      { ...session, payment_status: "unpaid" },
    ]) {
      assert.equal((await sendWebhook(event("checkout.session.completed", forged))).status, 200);
      assert.equal((await orderModel.findById(body.order._id).lean()).status, "pending_payment");
    }
  });

  test("webhook checkout.session.expired : commande annulée et stock rendu", async () => {
    const p = await product(shop, { stock: 4 });
    await inCart(awa, p, 3);
    const { body } = await order(awa);
    assert.equal(await stockOf(p), 1);
    const sessionId = (await orderModel.findById(body.order._id).lean()).payment.sessionId;

    const res = await sendWebhook(event("checkout.session.expired", { ...stripe.session(sessionId), status: "expired" }));
    assert.equal(res.status, 200);
    const cancelled = await orderModel.findById(body.order._id).lean();
    assert.equal(cancelled.status, "cancelled");
    assert.equal(cancelled.cancelReason, "expired");
    assert.equal(await stockOf(p), 4);
    assert.equal(await cartItemModel.countDocuments({ customerId: awa._id }), 1, "le panier est conservé");
  });

  test("annulation par le client : session Stripe fermée d'abord, stock rendu ; pas deux fois", async () => {
    const p = await product(shop, { stock: 2 });
    await inCart(awa, p, 2);
    const { body } = await order(awa);
    const id = body.order._id;

    assert.equal((await as(bob).post(`/customer/orders/${id}/cancel`)).status, 404, "commande d'un autre client");
    assert.equal((await as(bob).get(`/customer/orders/${id}`)).status, 404);

    const res = await as(awa).post(`/customer/orders/${id}/cancel`);
    assert.equal(res.status, 200);
    assert.equal(res.body.order.status, "cancelled");
    assert.equal(res.body.order.cancelReason, "customer");
    assert.equal(stripe.calls.expire.length, 1);
    assert.equal(await stockOf(p), 2);

    assert.equal((await as(awa).post(`/customer/orders/${id}/cancel`)).status, 409);
    assert.equal(await stockOf(p), 2, "stock rendu une seule fois");
    // Une nouvelle commande est de nouveau possible.
    assert.equal((await order(awa)).status, 201);
  });

  test("annulation alors que le client vient de payer : la commande reste payée", async () => {
    const p = await product(shop, { stock: 2 });
    await inCart(awa, p, 1);
    const { body } = await order(awa);
    stripe.pay((await orderModel.findById(body.order._id).lean()).payment.sessionId);

    const res = await as(awa).post(`/customer/orders/${body.order._id}/cancel`);
    assert.equal(res.status, 409);
    assert.equal(res.body.order.status, "paid");
    assert.equal(await stockOf(p), 1, "stock non rendu");
  });

  test("balayage : délai dépassé → annulée et stock rendu ; Stripe injoignable → rien n'est rendu", async () => {
    const p = await product(shop, { stock: 3 });
    await inCart(awa, p, 2);
    const { body } = await order(awa);
    await orderModel.updateOne({ _id: body.order._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });

    stripe.down = true;
    assert.equal(await expireStaleOrders(), 0);
    assert.equal((await orderModel.findById(body.order._id).lean()).status, "pending_payment");
    assert.equal(await stockOf(p), 1, "on ne rend pas le stock d'une commande peut-être payée");

    stripe.down = false;
    assert.equal(await expireStaleOrders(), 1);
    const expired = await orderModel.findById(body.order._id).lean();
    assert.equal(expired.status, "cancelled");
    assert.equal(expired.cancelReason, "expired");
    assert.equal(await stockOf(p), 3);
    assert.equal(stripe.session(expired.payment.sessionId).status, "expired", "plus personne ne peut payer");
  });

  test("mes commandes : les siennes seulement, paginées, de la plus récente à la plus ancienne", async () => {
    const p = await product(shop, { stock: 10 });
    await inCart(awa, p, 1); // une commande annulée laisse le panier intact
    for (let i = 0; i < 3; i += 1) {
      const { body } = await order(awa);
      await as(awa).post(`/customer/orders/${body.order._id}/cancel`);
    }
    await inCart(bob, p, 1);
    await order(bob);

    const res = await as(awa).get("/customer/orders?page=1&parPage=2");
    assert.equal(res.status, 200);
    assert.equal(res.body.totalOrder, 3);
    assert.equal(res.body.orders.length, 2);
    const [first] = res.body.orders;
    assert.deepEqual(Object.keys(first).sort(), ["_id", "createdAt", "currency", "images", "itemCount", "shops", "status", "total"]);
    assert.ok(new Date(res.body.orders[0].createdAt) >= new Date(res.body.orders[1].createdAt));
    assert.equal((await as(awa).get("/customer/orders?parPage=500")).status, 400);
  });

  // ---------------------------------------------------------------------------
  describe("Dashboard", () => {
    // Commande payée par Awa : un article chez « Chez Ami », un chez « Bon Prix ».
    const paidOrder = async () => {
      await inCart(awa, await product(shop, { price: 4000 }), 2);
      await inCart(awa, await product(otherShop, { price: 1500 }), 1);
      const { body } = await order(awa);
      stripe.pay((await orderModel.findById(body.order._id).lean()).payment.sessionId);
      await as(awa).get(`/customer/orders/${body.order._id}`);
      return body.order._id;
    };
    const asSeller = (seller) => ({
      get: (url) => request(app).get(`/api${url}`).set("Cookie", cookieFor(seller)),
      put: (url, body) => request(app).put(`/api${url}`).set("Cookie", cookieFor(seller)).send(body),
    });

    test("vendeur : seulement les commandes payées, et seulement SA partie", async () => {
      const id = await paidOrder();
      await inCart(bob, await product(shop), 1);
      await order(bob); // en attente de paiement : invisible pour le vendeur

      const res = await asSeller(shop).get("/seller/orders");
      assert.equal(res.status, 200);
      assert.equal(res.body.totalOrder, 1);
      const [mine] = res.body.orders;
      assert.equal(mine._id, id);
      assert.equal(mine.items.length, 1);
      assert.equal(mine.total, 8000 + 500);
      assert.equal(mine.status, "pending");
      assert.equal(mine.shippingAddress.city, "Abidjan", "adresse nécessaire pour expédier");

      const detail = await asSeller(otherShop).get(`/seller/orders/${id}`);
      assert.equal(detail.body.order.total, 1500 + 500);
      assert.equal(detail.body.order.items[0].unitPrice, 1500);

      const stranger = await activeWithShop("x@test.com", "Autre");
      assert.equal((await asSeller(stranger).get(`/seller/orders/${id}`)).status, 404);
      assert.equal((await asSeller(stranger).get("/seller/orders")).body.totalOrder, 0);
    });

    test("vendeur : la préparation avance seulement, sur SA partie ; jamais avant le paiement", async () => {
      const id = await paidOrder();
      const url = `/seller/orders/${id}/status`;

      assert.equal((await asSeller(shop).put(url, { status: "pending" })).status, 400);
      assert.equal((await asSeller(shop).put(url, { status: "perdu" })).status, 400);

      const shipped = await asSeller(shop).put(url, { status: "shipped" });
      assert.equal(shipped.status, 200);
      assert.equal(shipped.body.order.status, "shipped");

      const back = await asSeller(shop).put(url, { status: "processing" });
      assert.equal(back.status, 409, "pas de retour en arrière");
      assert.equal((await asSeller(shop).put(url, { status: "shipped" })).status, 409);
      assert.equal((await asSeller(shop).put(url, { status: "delivered" })).status, 200);

      const saved = await orderModel.findById(id).lean();
      assert.deepEqual(saved.shops.map((s) => s.status), ["delivered", "pending"], "l'autre boutique n'est pas touchée");

      await inCart(bob, await product(shop), 1);
      const unpaid = await order(bob);
      assert.equal((await asSeller(shop).put(`/seller/orders/${unpaid.body.order._id}/status`, { status: "processing" })).status, 404);
    });

    test("admin : toutes les commandes, filtre par statut, client et paiement visibles", async () => {
      const id = await paidOrder();
      await inCart(bob, await product(shop), 1);
      await order(bob);

      const all = await request(app).get("/api/admin/orders").set("Cookie", asRole("admin"));
      assert.equal(all.status, 200);
      assert.equal(all.body.totalOrder, 2);
      const paid = await request(app).get("/api/admin/orders?status=paid").set("Cookie", asRole("admin"));
      assert.equal(paid.body.totalOrder, 1);

      const detail = await request(app).get(`/api/admin/orders/${id}`).set("Cookie", asRole("admin"));
      assert.equal(detail.body.order.customer.email, "awa@test.com");
      assert.ok(detail.body.order.payment.paymentIntentId);
      assert.equal(detail.body.order.payment.checkoutUrl, undefined);

      assert.equal((await request(app).get("/api/admin/orders").set("Cookie", cookieFor(shop))).status, 403);
      assert.equal((await request(app).get("/api/admin/orders?status=autre").set("Cookie", asRole("admin"))).status, 400);
    });
  });
});
