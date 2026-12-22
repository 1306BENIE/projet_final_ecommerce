// Tests du chat : conversations client ↔ boutique et vendeur ↔ support,
// non-lus, pagination, limite d'envoi, et temps réel (socket.io authentifié).
const { customerCookie, cookieFor, asRole, randomId } = require("./helpers");

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const request = require("supertest");
const { io: connect } = require("socket.io-client");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const { initSocket, closeSocket } = require("../realtime/socket");
const { RATE_LIMIT } = require("../services/chat");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const adminModel = require("../models/adminModel");
const conversationModel = require("../models/conversationModel");
const messageModel = require("../models/messageModel");

const ORIGIN = "http://localhost:3000"; // seule origine autorisée (tests/helpers.js)
let baseUrl;

before(async () => {
  await startDb();
  const server = http.createServer(app);
  initSocket(server);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});
after(async () => {
  await closeSocket();
  await stopDb();
});

// Socket d'un navigateur : cookie de session, origine, application (boutique ou dashboard).
const sockets = [];
const openSocket = (cookie, app, origin = ORIGIN) =>
  new Promise((resolve, reject) => {
    const socket = connect(baseUrl, {
      transports: ["websocket"],
      extraHeaders: { ...(cookie && { cookie }), origin },
      auth: app ? { app } : {},
      reconnection: false,
      forceNew: true,
    });
    sockets.push(socket);
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (error) => {
      socket.close();
      reject(error);
    });
  });

const nextEvent = (socket, event, ms = 2000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`« ${event} » non reçu`)), ms);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

// Vérifie qu'un événement N'arrive PAS pendant `ms`.
const noEvent = (socket, event, ms = 300) =>
  new Promise((resolve, reject) => {
    const listener = (payload) => reject(new Error(`« ${event} » reçu à tort : ${JSON.stringify(payload)}`));
    socket.once(event, listener);
    setTimeout(() => {
      socket.off(event, listener);
      resolve();
    }, ms);
  });

describe("Chat", () => {
  let shop;
  let other;
  let hidden;
  let pending;
  let admin;
  let awa;
  let bob;

  const seller = (email, overrides = {}) =>
    sellerModel.create({
      name: `Vendeur ${email}`,
      email,
      password: "hash",
      method: "manually",
      status: "active",
      shopInfo: { shopName: `Boutique ${email}`, region: "Lagunes", city: "Abidjan", commune: "Cocody" },
      shopSlug: email.split("@")[0],
      ...overrides,
    });

  const customer = (name) => customerModel.create({ name, email: `${name}@test.com`, password: "hash", method: "manually" });

  const start = (who, sellerId) =>
    request(app).post("/api/customer/chat/conversations").set("Cookie", customerCookie(who)).send({ sellerId });

  const say = (who, conversationId, text) =>
    request(app)
      .post(`/api/customer/chat/conversations/${conversationId}/messages`)
      .set("Cookie", customerCookie(who))
      .send({ text });

  beforeEach(async () => {
    sockets.splice(0).forEach((socket) => socket.close());
    await clearDb();
    shop = await seller("shop@test.com");
    other = await seller("other@test.com");
    hidden = await seller("hidden@test.com", { status: "deactive" });
    pending = await seller("pending@test.com", { status: "pending", shopSlug: undefined });
    admin = await adminModel.create({ name: "Admin", email: "admin@test.com", password: "hash", image: "a.png" });
    awa = await customer("awa");
    bob = await customer("bob");
  });

  after(() => sockets.splice(0).forEach((socket) => socket.close()));

  test("accès : 401 sans la bonne session, 403 pour un autre rôle ou un vendeur non actif", async () => {
    const id = randomId();
    const customerRoutes = [
      ["get", "/api/customer/chat/conversations"],
      ["post", "/api/customer/chat/conversations"],
      ["get", `/api/customer/chat/conversations/${id}/messages`],
      ["post", `/api/customer/chat/conversations/${id}/messages`],
      ["put", `/api/customer/chat/conversations/${id}/read`],
    ];
    for (const [method, url] of customerRoutes) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
      // Une session vendeur (cookie accessToken) n'ouvre pas les routes client.
      assert.equal((await request(app)[method](url).set("Cookie", cookieFor(shop))).status, 401, `${method} ${url}`);
    }

    const sellerRoutes = [
      ["get", "/api/seller/chat/conversations"],
      ["get", `/api/seller/chat/conversations/${id}/messages`],
      ["post", `/api/seller/chat/conversations/${id}/messages`],
      ["put", `/api/seller/chat/conversations/${id}/read`],
      ["get", "/api/seller/chat/support/messages"],
      ["post", "/api/seller/chat/support/messages"],
      ["put", "/api/seller/chat/support/read"],
    ];
    for (const [method, url] of sellerRoutes) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
      assert.equal((await request(app)[method](url).set("Cookie", customerCookie(awa))).status, 401, `${method} ${url}`);
      assert.equal((await request(app)[method](url).set("Cookie", asRole("admin"))).status, 403, `${method} ${url}`);
    }

    const adminRoutes = [
      ["get", "/api/admin/chat/conversations"],
      ["get", `/api/admin/chat/sellers/${id}/messages`],
      ["post", `/api/admin/chat/sellers/${id}/messages`],
      ["put", `/api/admin/chat/sellers/${id}/read`],
    ];
    for (const [method, url] of adminRoutes) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
      assert.equal((await request(app)[method](url).set("Cookie", cookieFor(shop))).status, 403, `${method} ${url}`);
    }

    // Un vendeur en attente ne parle pas aux clients… mais peut écrire au support.
    const res = await request(app).get("/api/seller/chat/conversations").set("Cookie", cookieFor(pending));
    assert.equal(res.status, 403);
    const support = await request(app).get("/api/seller/chat/support/messages").set("Cookie", cookieFor(pending));
    assert.equal(support.status, 200);
  });

  test("validation : identifiants, message vide ou trop long, pagination bornée", async () => {
    const cookie = customerCookie(awa);
    assert.equal((await start(awa, "abc")).status, 400);
    assert.equal((await start(awa, { $ne: null })).status, 400);
    assert.equal((await request(app).post("/api/customer/chat/conversations").set("Cookie", cookie).send({})).status, 400);

    const { body } = await start(awa, shop._id);
    const conversationId = body.conversation._id;
    for (const text of [undefined, "", "     ", 42, { $gt: "" }, "x".repeat(1001)]) {
      const res = await say(awa, conversationId, text);
      assert.equal(res.status, 400, JSON.stringify(text));
    }
    assert.equal((await say(awa, "abc", "Bonjour")).status, 400);

    const messages = `/api/customer/chat/conversations/${conversationId}/messages`;
    for (const query of ["limit=0", "limit=51", "limit=abc", "before=abc"]) {
      assert.equal((await request(app).get(`${messages}?${query}`).set("Cookie", cookie)).status, 400, query);
    }
    assert.equal(
      (await request(app).post(`/api/admin/chat/sellers/abc/messages`).set("Cookie", asRole("admin")).send({ text: "Bonjour" }))
        .status,
      400
    );
  });

  test("ouverture : boutique visible uniquement, une seule conversation par client et boutique", async () => {
    assert.equal((await start(awa, hidden._id)).status, 404);
    assert.equal((await start(awa, pending._id)).status, 404);
    assert.equal((await start(awa, randomId())).status, 404);

    const first = await start(awa, shop._id);
    assert.equal(first.status, 201);
    assert.equal(first.body.conversation.seller.shopName, "Boutique shop@test.com");
    assert.equal(first.body.conversation.unread, 0);
    assert.equal(first.body.conversation.online, false);
    assert.equal(first.body.conversation.seller.email, undefined, "pas l'email du vendeur");

    const again = await start(awa, shop._id);
    assert.equal(again.status, 200);
    assert.equal(again.body.conversation._id, first.body.conversation._id);
    // Deux demandes simultanées : l'index unique garantit une seule conversation.
    await Promise.all([start(bob, shop._id), start(bob, shop._id)]);
    assert.equal(await conversationModel.countDocuments({ customerId: bob._id }), 1);
  });

  test("envoi : aperçu, non-lus de chaque côté, lecture, réponse du vendeur", async () => {
    const { body } = await start(awa, shop._id);
    const id = body.conversation._id;

    const sent = await say(awa, id, "   Bonjour, ce produit est-il disponible en bleu ?   ");
    assert.equal(sent.status, 201);
    assert.equal(sent.body.message.text, "Bonjour, ce produit est-il disponible en bleu ?");
    assert.equal(sent.body.message.senderRole, "customer");
    assert.equal(sent.body.message.senderId, undefined);

    let list = await request(app).get("/api/seller/chat/conversations").set("Cookie", cookieFor(shop));
    assert.equal(list.status, 200);
    assert.equal(list.body.conversations.length, 1);
    const [conversation] = list.body.conversations;
    assert.equal(conversation.unread, 1);
    assert.equal(conversation.customer.name, "awa");
    assert.equal(conversation.customer.email, undefined, "pas l'email du client");
    assert.equal(conversation.lastMessage.text, "Bonjour, ce produit est-il disponible en bleu ?");
    assert.equal(conversation.lastMessage.senderRole, "customer");

    const read = await request(app).put(`/api/seller/chat/conversations/${id}/read`).set("Cookie", cookieFor(shop));
    assert.equal(read.status, 200);
    list = await request(app).get("/api/seller/chat/conversations").set("Cookie", cookieFor(shop));
    assert.equal(list.body.conversations[0].unread, 0);

    const reply = await request(app)
      .post(`/api/seller/chat/conversations/${id}/messages`)
      .set("Cookie", cookieFor(shop))
      .send({ text: "Oui, en stock !" });
    assert.equal(reply.status, 201);
    const mine = await request(app).get("/api/customer/chat/conversations").set("Cookie", customerCookie(awa));
    assert.equal(mine.body.conversations[0].unread, 1);
    assert.equal(mine.body.conversations[0].lastMessage.senderRole, "seller");

    // Aperçu tronqué, message complet conservé.
    const long = "a".repeat(1000);
    await say(awa, id, long);
    const stored = await conversationModel.findById(id).lean();
    assert.equal(stored.lastMessage.text.length, 120);
    const history = await request(app).get(`/api/customer/chat/conversations/${id}/messages`).set("Cookie", customerCookie(awa));
    assert.equal(history.body.messages.at(-1).text, long);
  });

  test("isolation : chacun ne voit que ses conversations", async () => {
    const { body } = await start(awa, shop._id);
    const id = body.conversation._id;
    await say(awa, id, "Message privé");

    // Un autre client
    for (const [method, url] of [
      ["get", `/api/customer/chat/conversations/${id}/messages`],
      ["post", `/api/customer/chat/conversations/${id}/messages`],
      ["put", `/api/customer/chat/conversations/${id}/read`],
    ]) {
      const res = await request(app)[method](url).set("Cookie", customerCookie(bob)).send({ text: "Intrus" });
      assert.equal(res.status, 404, `${method} ${url}`);
    }
    assert.deepEqual((await request(app).get("/api/customer/chat/conversations").set("Cookie", customerCookie(bob))).body, {
      conversations: [],
    });

    // Une autre boutique
    for (const [method, url] of [
      ["get", `/api/seller/chat/conversations/${id}/messages`],
      ["post", `/api/seller/chat/conversations/${id}/messages`],
      ["put", `/api/seller/chat/conversations/${id}/read`],
    ]) {
      const res = await request(app)[method](url).set("Cookie", cookieFor(other)).send({ text: "Intrus" });
      assert.equal(res.status, 404, `${method} ${url}`);
    }
    assert.equal(await messageModel.countDocuments({ text: "Intrus" }), 0);

    // L'admin ne lit pas les échanges client ↔ boutique.
    const adminList = await request(app).get("/api/admin/chat/conversations").set("Cookie", cookieFor(admin));
    assert.deepEqual(adminList.body.conversations, []);
  });

  test("historique : pagination par « before », du plus ancien au plus récent", async () => {
    const { body } = await start(awa, shop._id);
    const id = body.conversation._id;
    await messageModel.insertMany(
      Array.from({ length: 35 }, (_, i) => ({
        conversationId: id,
        senderRole: i % 2 ? "seller" : "customer",
        senderId: i % 2 ? shop._id : awa._id,
        text: `Message ${i + 1}`,
      }))
    );
    const url = `/api/customer/chat/conversations/${id}/messages`;
    const first = await request(app).get(url).set("Cookie", customerCookie(awa));
    assert.equal(first.status, 200);
    assert.equal(first.body.messages.length, 30);
    assert.equal(first.body.hasMore, true);
    assert.equal(first.body.messages[0].text, "Message 6");
    assert.equal(first.body.messages.at(-1).text, "Message 35");

    const older = await request(app).get(`${url}?before=${first.body.messages[0]._id}`).set("Cookie", customerCookie(awa));
    assert.deepEqual(
      older.body.messages.map((m) => m.text),
      ["Message 1", "Message 2", "Message 3", "Message 4", "Message 5"]
    );
    assert.equal(older.body.hasMore, false);
  });

  test("boutique désactivée : historique lisible, nouveaux messages refusés", async () => {
    const { body } = await start(awa, shop._id);
    const id = body.conversation._id;
    await say(awa, id, "Bonjour");
    await sellerModel.updateOne({ _id: shop._id }, { status: "deactive" });

    const res = await say(awa, id, "Toujours là ?");
    assert.equal(res.status, 403);
    const history = await request(app).get(`/api/customer/chat/conversations/${id}/messages`).set("Cookie", customerCookie(awa));
    assert.equal(history.status, 200);
    assert.equal(history.body.messages.length, 1);
  });

  test("limite d'envoi : 429 au-delà de la limite par minute", async () => {
    const { body } = await start(awa, shop._id);
    const id = body.conversation._id;
    await messageModel.insertMany(
      Array.from({ length: RATE_LIMIT.MAX }, (_, i) => ({
        conversationId: id,
        senderRole: "customer",
        senderId: awa._id,
        text: `Spam ${i}`,
      }))
    );
    const res = await say(awa, id, "Encore un");
    assert.equal(res.status, 429);
    assert.match(res.body.error, /patientez/);
    // Le vendeur, lui, peut toujours répondre.
    const reply = await request(app)
      .post(`/api/seller/chat/conversations/${id}/messages`)
      .set("Cookie", cookieFor(shop))
      .send({ text: "Je vous réponds" });
    assert.equal(reply.status, 201);
  });

  test("support : un vendeur (même en attente) écrit à l'équipe admin, qui répond", async () => {
    let res = await request(app).get("/api/seller/chat/support/messages").set("Cookie", cookieFor(pending));
    assert.deepEqual(
      { conversationId: res.body.conversationId, messages: res.body.messages, hasMore: res.body.hasMore },
      { conversationId: null, messages: [], hasMore: false }
    );

    res = await request(app)
      .post("/api/seller/chat/support/messages")
      .set("Cookie", cookieFor(pending))
      .send({ text: "Bonjour, quand mon compte sera-t-il validé ?" });
    assert.equal(res.status, 201);

    let list = await request(app).get("/api/admin/chat/conversations").set("Cookie", cookieFor(admin));
    assert.equal(list.body.conversations.length, 1);
    assert.equal(list.body.conversations[0].seller.email, "pending@test.com");
    assert.equal(list.body.conversations[0].seller.status, "pending");
    assert.equal(list.body.conversations[0].unread, 1);

    // N'importe quel admin répond dans la même conversation.
    res = await request(app)
      .post(`/api/admin/chat/sellers/${pending._id}/messages`)
      .set("Cookie", asRole("admin"))
      .send({ text: "Complétez les informations de votre boutique." });
    assert.equal(res.status, 201);
    assert.equal(await conversationModel.countDocuments({ kind: "admin_seller" }), 1);

    res = await request(app).get("/api/seller/chat/support/messages").set("Cookie", cookieFor(pending));
    assert.equal(res.body.unread, 1);
    assert.deepEqual(
      res.body.messages.map((m) => m.senderRole),
      ["seller", "admin"]
    );
    await request(app).put("/api/seller/chat/support/read").set("Cookie", cookieFor(pending));
    res = await request(app).get("/api/seller/chat/support/messages").set("Cookie", cookieFor(pending));
    assert.equal(res.body.unread, 0);

    // Un autre vendeur ne voit pas ce support.
    res = await request(app).get("/api/seller/chat/support/messages").set("Cookie", cookieFor(shop));
    assert.deepEqual(res.body.messages, []);

    // L'admin peut écrire le premier ; un vendeur inconnu → 404.
    res = await request(app).get(`/api/admin/chat/sellers/${shop._id}/messages`).set("Cookie", cookieFor(admin));
    assert.equal(res.status, 200);
    assert.equal(res.body.conversationId, null);
    res = await request(app)
      .post(`/api/admin/chat/sellers/${shop._id}/messages`)
      .set("Cookie", cookieFor(admin))
      .send({ text: "Bienvenue !" });
    assert.equal(res.status, 201);
    for (const method of ["get", "post"]) {
      res = await request(app)[method](`/api/admin/chat/sellers/${randomId()}/messages`).set("Cookie", cookieFor(admin)).send({ text: "?" });
      assert.equal(res.status, 404, method);
    }
    list = await request(app).get("/api/admin/chat/conversations").set("Cookie", cookieFor(admin));
    assert.equal(list.body.conversations.length, 2);
  });

  test("socket : refusé sans session valide, depuis un autre site ou sans application", async () => {
    await assert.rejects(openSocket(null, "shop"));
    await assert.rejects(openSocket("customerToken=faux", "shop"));
    // Jeton vendeur dans le cookie client : refusé.
    await assert.rejects(openSocket(`customerToken=${cookieFor(shop).split("=")[1]}`, "shop"));
    // Mot de passe changé depuis (tokenVersion) : refusé.
    await assert.rejects(openSocket(customerCookie(awa, 1), "shop"));
    // Vendeur supprimé : refusé.
    await assert.rejects(openSocket(asRole("seller"), "dashboard"));
    // Bon cookie, mais page d'un autre site.
    await assert.rejects(openSocket(customerCookie(awa), "shop", "https://pirate.example"));
    // Bon cookie, application non précisée.
    await assert.rejects(openSocket(customerCookie(awa), undefined));

    // Le navigateur envoie les deux cookies : chaque application lit le sien.
    const both = `${customerCookie(awa)}; ${cookieFor(shop)}`;
    const shopSocket = await openSocket(both, "shop");
    const dashboardSocket = await openSocket(both, "dashboard");
    assert.ok(shopSocket.connected && dashboardSocket.connected);
  });

  test("socket : un message est poussé aux deux participants, et à eux seuls", async () => {
    const { body } = await start(awa, shop._id);
    const id = body.conversation._id;
    const awaTab1 = await openSocket(customerCookie(awa), "shop");
    const awaTab2 = await openSocket(customerCookie(awa), "shop");
    const shopSocket = await openSocket(cookieFor(shop), "dashboard");
    const bobSocket = await openSocket(customerCookie(bob), "shop");
    const otherSocket = await openSocket(cookieFor(other), "dashboard");
    const adminSocket = await openSocket(cookieFor(admin), "dashboard");

    const received = Promise.all([
      nextEvent(shopSocket, "chat:message"),
      nextEvent(awaTab1, "chat:message"),
      nextEvent(awaTab2, "chat:message"),
    ]);
    const silent = Promise.all([
      noEvent(bobSocket, "chat:message"),
      noEvent(otherSocket, "chat:message"),
      noEvent(adminSocket, "chat:message"),
    ]);
    await say(awa, id, "Bonjour !");
    const [toShop, toAwa, toAwaTab2] = await received;
    await silent;

    assert.equal(toShop.message.text, "Bonjour !");
    assert.equal(toShop.conversation._id, id);
    assert.equal(toShop.conversation.unread, 1, "non lu pour la boutique");
    assert.equal(toAwa.conversation.unread, 0, "lu pour l'expéditrice");
    assert.deepEqual(toAwaTab2, toAwa);

    // Lecture : les autres onglets du lecteur en sont informés.
    const readEvent = nextEvent(shopSocket, "chat:read");
    await request(app).put(`/api/seller/chat/conversations/${id}/read`).set("Cookie", cookieFor(shop));
    assert.equal((await readEvent).conversationId, id);
  });

  test("socket : le support est poussé au vendeur et à tous les admins", async () => {
    const shopSocket = await openSocket(cookieFor(shop), "dashboard");
    const admin1 = await openSocket(cookieFor(admin), "dashboard");
    const admin2 = await openSocket(cookieFor(admin), "dashboard");
    const awaSocket = await openSocket(customerCookie(awa), "shop");

    const received = Promise.all([nextEvent(admin1, "chat:message"), nextEvent(admin2, "chat:message")]);
    const silent = noEvent(awaSocket, "chat:message");
    await request(app).post("/api/seller/chat/support/messages").set("Cookie", cookieFor(shop)).send({ text: "Aide" });
    const [toAdmin] = await received;
    await silent;
    assert.equal(toAdmin.message.senderRole, "seller");
    assert.equal(toAdmin.conversation.unread, 1);

    const reply = nextEvent(shopSocket, "chat:message");
    await request(app).post(`/api/admin/chat/sellers/${shop._id}/messages`).set("Cookie", cookieFor(admin)).send({ text: "Voilà" });
    assert.equal((await reply).message.senderRole, "admin");
  });

  test("présence : le client voit sa boutique passer en ligne puis hors ligne", async () => {
    const { body } = await start(awa, shop._id);
    assert.equal(body.conversation.online, false);
    const awaSocket = await openSocket(customerCookie(awa), "shop");
    const bobSocket = await openSocket(customerCookie(bob), "shop");
    await new Promise((resolve) => setTimeout(resolve, 100)); // abonnements à la présence

    const online = nextEvent(awaSocket, "chat:presence");
    const silent = noEvent(bobSocket, "chat:presence");
    const shopSocket = await openSocket(cookieFor(shop), "dashboard");
    assert.deepEqual(await online, { key: `seller:${shop._id}`, online: true });
    await silent;

    const list = await request(app).get("/api/customer/chat/conversations").set("Cookie", customerCookie(awa));
    assert.equal(list.body.conversations[0].online, true);

    // Un deuxième onglet ne change rien ; la fermeture du dernier, si.
    const shopTab2 = await openSocket(cookieFor(shop), "dashboard");
    await noEvent(awaSocket, "chat:presence");
    shopSocket.close();
    await noEvent(awaSocket, "chat:presence");
    const offline = nextEvent(awaSocket, "chat:presence");
    shopTab2.close();
    assert.deepEqual(await offline, { key: `seller:${shop._id}`, online: false });
  });

  test("présence : une nouvelle conversation abonne aussitôt les deux participants", async () => {
    const awaSocket = await openSocket(customerCookie(awa), "shop");
    const shopSocket = await openSocket(cookieFor(shop), "dashboard");
    await start(awa, shop._id);
    await new Promise((resolve) => setTimeout(resolve, 100));

    const offline = nextEvent(awaSocket, "chat:presence");
    shopSocket.close();
    assert.deepEqual(await offline, { key: `seller:${shop._id}`, online: false });
  });
});
