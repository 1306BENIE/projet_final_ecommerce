// Tests de l'espace client de la boutique (/api/customer/*) avec une base
// MongoDB en mémoire : compte (inscription, connexion, session, mot de passe),
// panier et liste de souhaits (propriété, stock, visibilité, limites).
const { customerCookie, cookieFrom, asRole, tokenFor } = require("./helpers");
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const categoryModel = require("../models/categoryModel");
const productModel = require("../models/productModel");
const cartItemModel = require("../models/cartItemModel");
const wishlistItemModel = require("../models/wishlistItemModel");
const { CART_LIMITS } = require("../models/cartItemModel");
const { WISHLIST_LIMITS } = require("../models/wishlistItemModel");

const PASSWORD = "motdepasse-de-test";

before(startDb);
after(stopDb);

const register = (fields = {}) =>
  request(app)
    .post("/api/customer/register")
    .send({ name: "Awa Client", email: "awa@test.com", password: PASSWORD, ...fields });

// ---------------------------------------------------------------------------
describe("Compte client", () => {
  beforeEach(clearDb);

  test("inscription : 201, cookie customerToken sécurisé, aucun mot de passe renvoyé", async () => {
    const res = await register({ email: "  AWA@Test.com " });
    assert.equal(res.status, 201);
    assert.deepEqual(Object.keys(res.body.userInfo).sort(), ["_id", "email", "name", "role"]);
    assert.equal(res.body.userInfo.email, "awa@test.com");
    assert.equal(res.body.userInfo.role, "customer");
    const cookie = res.headers["set-cookie"].join(";");
    assert.match(cookie, /customerToken=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.doesNotMatch(cookie, /accessToken=/, "le cookie du dashboard n'est pas touché");
    const saved = await customerModel.findOne({ email: "awa@test.com" }).select("+password").lean();
    assert.notEqual(saved.password, PASSWORD, "mot de passe haché");
  });

  test("inscription avec un email déjà pris (casse différente) → 409", async () => {
    await register();
    const res = await register({ email: "Awa@TEST.com" });
    assert.equal(res.status, 409);
  });

  test("un vendeur peut créer un compte client avec le même email", async () => {
    await sellerModel.create({ name: "V", email: "awa@test.com", password: "x", method: "manually" });
    assert.equal((await register()).status, 201);
  });

  test("inscription : mot de passe trop court, nom vide, injection d'opérateur → 400", async () => {
    assert.equal((await register({ password: "court" })).status, 400);
    assert.equal((await register({ name: "  " })).status, 400);
    assert.equal((await register({ email: { $ne: null } })).status, 400);
  });

  test("connexion : même message pour un email inconnu et un mauvais mot de passe", async () => {
    await register();
    const wrong = await request(app).post("/api/customer/login").send({ email: "awa@test.com", password: "mauvais-mdp" });
    const unknown = await request(app).post("/api/customer/login").send({ email: "inconnu@test.com", password: PASSWORD });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error, unknown.body.error);

    const ok = await request(app).post("/api/customer/login").send({ email: "AWA@test.com", password: PASSWORD });
    assert.equal(ok.status, 200);
    assert.ok(cookieFrom(ok, "customerToken"));
  });

  test("GET /customer/me : sans cookie → 401 ; avec la session → le client", async () => {
    assert.equal((await request(app).get("/api/customer/me")).status, 401);
    const res = await register();
    const me = await request(app).get("/api/customer/me").set("Cookie", cookieFrom(res, "customerToken"));
    assert.equal(me.status, 200);
    assert.equal(me.body.userInfo.email, "awa@test.com");
  });

  test("un jeton vendeur dans le cookie client n'ouvre pas la boutique → 401", async () => {
    const seller = await sellerModel.create({ name: "V", email: "v@test.com", password: "x", method: "manually" });
    const res = await request(app)
      .get("/api/customer/me")
      .set("Cookie", `customerToken=${tokenFor("seller", seller._id)}`);
    assert.equal(res.status, 401);
  });

  test("une session client n'ouvre pas le dashboard → 401 / 403", async () => {
    const customer = await customerModel.create({ name: "C", email: "c@test.com", password: "x", method: "manually" });
    // Le cookie client seul : le dashboard ne le lit pas.
    const dashboard = await request(app).get("/api/category-get").set("Cookie", customerCookie(customer));
    assert.equal(dashboard.status, 401);
    // Même placé dans le cookie du dashboard, le rôle client est refusé.
    const asStaffCookie = await request(app).get("/api/category-get").set("Cookie", asRole("customer"));
    assert.equal(asStaffCookie.status, 403);
  });

  test("compte supprimé depuis l'émission du jeton → 401 et cookie effacé", async () => {
    const customer = await customerModel.create({ name: "C", email: "c@test.com", password: "x", method: "manually" });
    await customerModel.deleteOne({ _id: customer._id });
    const res = await request(app).get("/api/customer/me").set("Cookie", customerCookie(customer));
    assert.equal(res.status, 401);
    assert.match(res.headers["set-cookie"].join(";"), /customerToken=;/);
  });

  test("changer de mot de passe déconnecte les autres sessions, pas la session en cours", async () => {
    const created = await register();
    const laptop = cookieFrom(created, "customerToken");
    const phone = cookieFrom(
      await request(app).post("/api/customer/login").send({ email: "awa@test.com", password: PASSWORD }),
      "customerToken"
    );

    const wrong = await request(app)
      .put("/api/customer/password")
      .set("Cookie", laptop)
      .send({ oldPassword: "pas-le-bon", newPassword: "nouveau-mdp-123" });
    assert.equal(wrong.status, 400);

    const res = await request(app)
      .put("/api/customer/password")
      .set("Cookie", laptop)
      .send({ oldPassword: PASSWORD, newPassword: "nouveau-mdp-123" });
    assert.equal(res.status, 200);
    const renewed = cookieFrom(res, "customerToken");

    assert.equal((await request(app).get("/api/customer/me").set("Cookie", phone)).status, 401, "autre appareil");
    assert.equal((await request(app).get("/api/customer/me").set("Cookie", laptop)).status, 401, "ancien jeton");
    assert.equal((await request(app).get("/api/customer/me").set("Cookie", renewed)).status, 200, "session en cours");

    const relogin = await request(app).post("/api/customer/login").send({ email: "awa@test.com", password: "nouveau-mdp-123" });
    assert.equal(relogin.status, 200);
  });

  test("POST /customer/logout efface le cookie client seulement", async () => {
    const res = await request(app).post("/api/customer/logout");
    assert.equal(res.status, 200);
    const cookie = res.headers["set-cookie"].join(";");
    assert.match(cookie, /customerToken=;/);
    assert.doesNotMatch(cookie, /accessToken=/);
  });
});

// ---------------------------------------------------------------------------
describe("Panier et liste de souhaits", () => {
  let awa; // cliente
  let bob; // autre client
  let shop;
  let otherShop;
  let category;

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

  let counter = 0;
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
    put: (url, body) => request(app).put(`/api${url}`).set("Cookie", customerCookie(customer)).send(body),
    delete: (url) => request(app).delete(`/api${url}`).set("Cookie", customerCookie(customer)),
  });
  const addToCart = (customer, p, quantity) =>
    as(customer).post("/customer/cart", { productId: String(p._id), ...(quantity !== undefined && { quantity }) });

  beforeEach(async () => {
    await clearDb();
    category = await categoryModel.create({ name: "Chaussures", slug: "chaussures", image: "https://x/c.png" });
    shop = await activeWithShop("shop@test.com", "Chez Ami");
    otherShop = await activeWithShop("other@test.com", "Bon Prix");
    [awa, bob] = await customerModel.create([
      { name: "Awa", email: "awa@test.com", password: "x", method: "manually" },
      { name: "Bob", email: "bob@test.com", password: "x", method: "manually" },
    ]);
  });

  test("sans session → 401 sur toutes les routes", async () => {
    const id = "507f1f77bcf86cd799439011";
    for (const [method, url] of [
      ["get", "/api/customer/cart"],
      ["post", "/api/customer/cart"],
      ["put", `/api/customer/cart/${id}`],
      ["delete", `/api/customer/cart/${id}`],
      ["get", "/api/customer/wishlist"],
      ["put", `/api/customer/wishlist/${id}`],
      ["delete", `/api/customer/wishlist/${id}`],
    ]) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
    }
  });

  test("ajout : identifiant ou quantité invalides → 400", async () => {
    const p = await product(shop);
    for (const quantity of [0, -1, 1.5, "2", CART_LIMITS.QUANTITY_MAX + 1]) {
      assert.equal((await addToCart(awa, p, quantity)).status, 400, `quantité ${JSON.stringify(quantity)}`);
    }
    assert.equal((await as(awa).post("/customer/cart", { productId: "abc" })).status, 400);
    assert.equal((await as(awa).post("/customer/cart", { productId: { $ne: null } })).status, 400);
    assert.equal((await as(awa).put("/customer/cart/abc", { quantity: 1 })).status, 400);
  });

  test("ajout : produit inconnu ou vendeur non visible → 404 ; rupture → 409", async () => {
    const pending = await sellerModel.create({ name: "P", email: "p@test.com", password: "x", method: "manually" });
    assert.equal((await addToCart(awa, { _id: "507f1f77bcf86cd799439011" })).status, 404);
    assert.equal((await addToCart(awa, await product(pending))).status, 404);
    assert.equal((await addToCart(awa, await product(shop, { stock: 0 }))).status, 409);
  });

  test("ajouter deux fois augmente la quantité ; jamais plus que le stock", async () => {
    const p = await product(shop, { stock: 4 });
    assert.equal((await addToCart(awa, p, 2)).status, 200);
    const res = await addToCart(awa, p);
    assert.equal(res.status, 200);
    assert.equal(res.body.cart.shops[0].items[0].quantity, 3);
    assert.equal(await cartItemModel.countDocuments(), 1, "une seule ligne");

    const tooMany = await addToCart(awa, p, 2);
    assert.equal(tooMany.status, 409);
    assert.match(tooMany.body.error, /déjà 3 exemplaires/);
  });

  test("le panier est calculé par le serveur sur le prix payé, groupé par boutique", async () => {
    const a = await product(shop, { price: 12990, discount: 10 }); // 11 691
    const b = await product(otherShop, { price: 5000 });
    await addToCart(awa, a, 2);
    const res = await addToCart(awa, b);
    const { cart } = res.body;
    assert.equal(cart.shops.length, 2);
    assert.equal(cart.shops[0].shop.name, "Chez Ami");
    assert.equal(cart.shops[0].subtotal, 23382);
    assert.equal(cart.shops[0].items[0].lineTotal, 23382);
    assert.equal(cart.subtotal, 28382);
    assert.equal(cart.itemCount, 3);
    assert.equal(cart.count, 3);
    assert.equal(cart.canCheckout, true);
    const body = JSON.stringify(res.body);
    assert.doesNotMatch(body, /publicId|shop@test\.com|password/);
  });

  test("chaque client ne voit et ne modifie que son panier", async () => {
    const p = await product(shop);
    await addToCart(awa, p, 2);

    const bobCart = await as(bob).get("/customer/cart");
    assert.equal(bobCart.body.cart.count, 0);
    assert.equal((await as(bob).put(`/customer/cart/${p._id}`, { quantity: 1 })).status, 404);
    await as(bob).delete(`/customer/cart/${p._id}`);

    const awaCart = await as(awa).get("/customer/cart");
    assert.equal(awaCart.body.cart.count, 2, "le panier d'Awa est intact");
  });

  test("modifier la quantité : ligne absente → 404, au-delà du stock → 409, sinon 200", async () => {
    const p = await product(shop, { stock: 3 });
    assert.equal((await as(awa).put(`/customer/cart/${p._id}`, { quantity: 1 })).status, 404);
    await addToCart(awa, p);
    assert.equal((await as(awa).put(`/customer/cart/${p._id}`, { quantity: 4 })).status, 409);
    const ok = await as(awa).put(`/customer/cart/${p._id}`, { quantity: 3 });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.cart.itemCount, 3);
  });

  test("retirer : la ligne disparaît, et le répéter ne provoque pas d'erreur", async () => {
    const p = await product(shop);
    await addToCart(awa, p);
    const res = await as(awa).delete(`/customer/cart/${p._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.cart.count, 0);
    assert.equal((await as(awa).delete(`/customer/cart/${p._id}`)).status, 200);
  });

  test("vendeur suspendu, rupture ou stock insuffisant : lignes signalées et hors total", async () => {
    const ok = await product(shop, { price: 1000 });
    const suspended = await product(otherShop);
    const soldOut = await product(shop);
    const scarce = await product(shop, { stock: 5 });
    for (const [p, q] of [[ok, 1], [suspended, 1], [soldOut, 1], [scarce, 4]]) await addToCart(awa, p, q);

    await sellerModel.updateOne({ _id: otherShop._id }, { status: "deactive" });
    await productModel.updateOne({ _id: soldOut._id }, { stock: 0 });
    await productModel.updateOne({ _id: scarce._id }, { stock: 2 });

    const { cart } = (await as(awa).get("/customer/cart")).body;
    assert.deepEqual(
      cart.unavailable.map((i) => [i.product.name, i.issue]).sort(),
      [[soldOut.name, "out_of_stock"], [suspended.name, "unavailable"]].sort()
    );
    const scarceLine = cart.shops[0].items.find((i) => i.product.name === scarce.name);
    assert.equal(scarceLine.issue, "insufficient_stock");
    assert.equal(scarceLine.maxQuantity, 2);
    assert.equal(cart.subtotal, 1000, "seul l'article disponible compte");
    assert.equal(cart.itemCount, 1);
    assert.equal(cart.canCheckout, false, "le stock insuffisant bloque la commande");

    await as(awa).put(`/customer/cart/${scarce._id}`, { quantity: 2 });
    assert.equal((await as(awa).get("/customer/cart")).body.cart.canCheckout, true);
    // On ne peut plus augmenter un produit devenu indisponible.
    assert.equal((await as(awa).put(`/customer/cart/${suspended._id}`, { quantity: 1 })).status, 409);
  });

  test("un produit supprimé disparaît du panier et de la liste de souhaits", async () => {
    const p = await product(shop);
    await addToCart(awa, p);
    await as(awa).put(`/customer/wishlist/${p._id}`);
    await productModel.deleteOne({ _id: p._id });

    assert.equal((await as(awa).get("/customer/cart")).body.cart.count, 0);
    assert.equal((await as(awa).get("/customer/wishlist")).body.wishlist.items.length, 0);
    assert.equal(await cartItemModel.countDocuments(), 0);
    assert.equal(await wishlistItemModel.countDocuments(), 0);
  });

  test(`panier limité à ${CART_LIMITS.LINES_MAX} produits différents → 409`, async () => {
    const products = await productModel.insertMany(
      Array.from({ length: CART_LIMITS.LINES_MAX + 1 }, (_, i) => ({
        sellerId: shop._id,
        categoryId: category._id,
        name: `Lot ${i}`,
        slug: `lot-${i}-abcdef01`,
        brand: "Marque",
        price: 100,
        stock: 5,
        description: "Description.",
        images: [{ url: "https://x/i.png", publicId: "i" }],
      }))
    );
    await cartItemModel.insertMany(
      products.slice(0, CART_LIMITS.LINES_MAX).map((p) => ({ customerId: awa._id, productId: p._id, quantity: 1 }))
    );
    assert.equal((await addToCart(awa, products.at(-1))).status, 409);
    // Augmenter un produit déjà présent reste possible.
    assert.equal((await addToCart(awa, products[0])).status, 200);
  });

  test("liste de souhaits : ajout idempotent, retrait, isolation entre clients", async () => {
    const a = await product(shop);
    const b = await product(otherShop);
    await as(awa).put(`/customer/wishlist/${a._id}`);
    await as(awa).put(`/customer/wishlist/${a._id}`);
    const res = await as(awa).put(`/customer/wishlist/${b._id}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.wishlist.productIds, [String(b._id), String(a._id)], "plus récent d'abord");
    assert.equal(await wishlistItemModel.countDocuments(), 2);
    assert.doesNotMatch(JSON.stringify(res.body), /publicId|password/);

    assert.equal((await as(bob).get("/customer/wishlist")).body.wishlist.items.length, 0);
    await as(bob).delete(`/customer/wishlist/${a._id}`);

    const removed = await as(awa).delete(`/customer/wishlist/${a._id}`);
    assert.deepEqual(removed.body.wishlist.productIds, [String(b._id)]);
  });

  test("liste de souhaits : produit non visible → 404 ; vendeur suspendu ensuite → available: false", async () => {
    const pending = await sellerModel.create({ name: "P", email: "p@test.com", password: "x", method: "manually" });
    assert.equal((await as(awa).put(`/customer/wishlist/${(await product(pending))._id}`)).status, 404);

    const p = await product(otherShop);
    await as(awa).put(`/customer/wishlist/${p._id}`);
    await sellerModel.updateOne({ _id: otherShop._id }, { status: "deactive" });
    const { items } = (await as(awa).get("/customer/wishlist")).body.wishlist;
    assert.equal(items.length, 1);
    assert.equal(items[0].available, false);
  });

  test(`liste de souhaits limitée à ${WISHLIST_LIMITS.ITEMS_MAX} produits → 409`, async () => {
    const p = await product(shop);
    await wishlistItemModel.insertMany(
      Array.from({ length: WISHLIST_LIMITS.ITEMS_MAX }, () => ({
        customerId: awa._id,
        productId: new productModel()._id,
      }))
    );
    assert.equal((await as(awa).put(`/customer/wishlist/${p._id}`)).status, 409);
  });
});
