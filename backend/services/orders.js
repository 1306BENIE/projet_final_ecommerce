const { Types } = require("mongoose");
const orderModel = require("../models/orderModel");
const productModel = require("../models/productModel");
const cartItemModel = require("../models/cartItemModel");
const HttpError = require("../utiles/httpError");
const { loadCart } = require("./cart");
const { stripe, isPaymentConfigured } = require("./payments");
const { currency, shippingFeePerShop, shopUrl, commissionPercent } = require("../utiles/shopConfig");
const { commissionOn } = require("../utiles/pricing");

const { ORDER_LIMITS } = orderModel;
const PENDING = "pending_payment";

const PAYMENT_UNAVAILABLE = "Le paiement est momentanément indisponible, réessayez dans quelques instants";
const PAYMENTS_DISABLED = "Le paiement en ligne n'est pas encore activé sur cette boutique";

// Cycle d'une commande
// --------------------
// 1. createOrder : la commande est enregistrée (copie des prix), le stock est
//    RÉSERVÉ (décrémenté de façon atomique), puis une page de paiement Stripe
//    (Checkout) est créée. Le client y est redirigé.
// 2. Seul Stripe dit qu'une commande est payée : par le webhook signé
//    (checkout.session.completed), ou quand le serveur relit lui-même la
//    session (syncOrder, au retour du client). Jamais sur parole du navigateur.
// 3. Sans paiement dans le délai (ou si le client annule), la session Stripe
//    est d'abord fermée, puis la commande est annulée et le stock rendu.
//    Fermer la session AVANT d'annuler garantit qu'un client ne peut pas payer
//    une commande dont le stock a déjà été rendu.

const allItems = (order) => order.shops.flatMap((shop) => shop.items);
const sum = (values) => values.reduce((total, value) => total + value, 0);

// Montants de la commande qui serait passée avec ce panier (aperçu et création).
const summarize = (cart) => {
  const fee = shippingFeePerShop();
  const shippingFee = fee * cart.shops.length;
  return {
    currency: currency(),
    itemCount: cart.itemCount,
    subtotal: cart.subtotal,
    shippingFeePerShop: fee,
    shippingFee,
    total: cart.subtotal + shippingFee,
  };
};

// Copie figée du panier : la commande ne bouge plus si les produits changent.
// La commission de la plateforme est calculée ici, au taux du moment.
const buildShops = (cart, percent) => {
  const fee = shippingFeePerShop();
  return cart.shops.map(({ shop, items }) => {
    const orderItems = items
      .filter((item) => !item.issue)
      .map(({ product, quantity, lineTotal }) => ({
        productId: product._id,
        name: product.name,
        slug: product.slug,
        image: product.images[0]?.url || "",
        unitPrice: product.finalPrice,
        quantity,
        lineTotal,
      }));
    const subtotal = sum(orderItems.map((item) => item.lineTotal));
    return {
      sellerId: shop._id,
      shopName: shop.name || "Boutique",
      items: orderItems,
      subtotal,
      shippingFee: fee,
      total: subtotal + fee,
      commission: commissionOn(subtotal, percent),
      status: "pending",
    };
  });
};

// Rend le stock réservé (commande annulée, ou création interrompue).
const releaseStock = (items) =>
  items.length
    ? productModel.bulkWrite(
        items.map((item) => ({
          updateOne: { filter: { _id: item.productId }, update: { $inc: { stock: item.quantity } } },
        })),
        { ordered: false }
      )
    : null;

// Réserve le stock de chaque article. Chaque décrément est conditionnel : il
// n'a lieu que s'il reste assez d'exemplaires ET si le prix n'a pas changé
// depuis la lecture du panier. Deux clients ne peuvent donc pas acheter le
// dernier exemplaire. Si un seul article échoue, tout ce qui a été réservé est rendu.
const reserveStock = async (items) => {
  const results = await Promise.all(
    items.map((item) =>
      productModel.updateOne(
        { _id: item.productId, stock: { $gte: item.quantity }, finalPrice: item.unitPrice },
        { $inc: { stock: -item.quantity } }
      )
    )
  );
  const reserved = items.filter((_, i) => results[i].modifiedCount === 1);
  if (reserved.length === items.length) return true;
  await releaseStock(reserved);
  return false;
};

// Page de paiement hébergée par Stripe : une ligne par article et une ligne de
// livraison par boutique. Le montant total est donc calculé par le serveur.
const createCheckoutSession = (order, customer) => {
  const id = String(order._id);
  const line = (name, amount, quantity, image) => ({
    quantity,
    price_data: {
      currency: order.currency,
      unit_amount: amount,
      product_data: { name, ...(image.startsWith("https://") && { images: [image] }) },
    },
  });
  const lineItems = order.shops.flatMap((shop) => [
    ...shop.items.map((item) => line(item.name, item.unitPrice, item.quantity, item.image)),
    ...(shop.shippingFee > 0 ? [line(`Livraison — ${shop.shopName}`, shop.shippingFee, 1, "")] : []),
  ]);
  const back = (result) => `${shopUrl()}/account/orders/${id}?paiement=${result}`;

  return stripe().checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      customer_email: customer.email,
      client_reference_id: id,
      metadata: { orderId: id },
      payment_intent_data: { metadata: { orderId: id } },
      expires_at: Math.floor(order.expiresAt.getTime() / 1000),
      locale: "fr",
      success_url: back("ok"),
      cancel_url: back("annule"),
    },
    // Rejouer la requête (réseau coupé) ne crée pas une deuxième page de paiement.
    { idempotencyKey: `order-${id}` }
  );
};

// Ferme la page de paiement Stripe, puis renvoie son état final.
// Si Stripe refuse (session déjà payée ou expirée), on relit la session pour
// savoir laquelle. Stripe injoignable : 503, rien n'est annulé.
const closeSession = async (sessionId) => {
  try {
    return await stripe().checkout.sessions.expire(sessionId);
  } catch {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      if (session.status !== "open") return session;
    } catch (error) {
      console.error("Stripe : impossible de lire la session", sessionId, error.message);
    }
    throw new HttpError(503, PAYMENT_UNAVAILABLE);
  }
};

// Paiement confirmé par Stripe (session lue sur Stripe, ou reçue par le webhook signé).
// Vérifie que la session correspond bien à la commande (identifiant, montant,
// devise) avant de la marquer payée. Idempotent : Stripe peut envoyer le même
// événement plusieurs fois. Renvoie la commande à jour (ou null si inconnue).
const markPaid = async (session) => {
  const orderId = session.metadata?.orderId || session.client_reference_id;
  if (!Types.ObjectId.isValid(orderId)) return null;
  const order = await orderModel.findById(orderId).lean();
  if (!order || session.payment_status !== "paid") return order;

  const knownSession = order.payment?.sessionId;
  if ((knownSession && knownSession !== session.id) || session.amount_total !== order.total || session.currency !== order.currency) {
    console.error(`Paiement Stripe incohérent pour la commande ${orderId} (session ${session.id}) : non pris en compte`);
    return order;
  }
  if (order.status === "paid") return order;
  if (order.status === "cancelled") {
    // Ne devrait pas arriver (la session est fermée avant toute annulation) :
    // à rembourser depuis le tableau de bord Stripe.
    console.error(`Paiement reçu pour la commande annulée ${orderId} (session ${session.id}) : à rembourser`);
    return order;
  }

  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  const paid = await orderModel
    .findOneAndUpdate(
      { _id: order._id, status: PENDING },
      {
        $set: {
          status: "paid",
          "payment.sessionId": session.id,
          "payment.paidAt": new Date(),
          "payment.amountReceived": session.amount_total,
          ...(paymentIntent && { "payment.paymentIntentId": paymentIntent }),
        },
        $unset: { "payment.checkoutUrl": 1 },
      },
      { new: true }
    )
    .lean();
  // Un autre appel (webhook et retour du client en même temps) est passé avant.
  if (!paid) return orderModel.findById(order._id).lean();

  // Les articles achetés quittent le panier ; le reste du panier est conservé.
  await cartItemModel.deleteMany({
    customerId: paid.customerId,
    productId: { $in: allItems(paid).map((item) => item.productId) },
  });
  return paid;
};

// Annule une commande en attente et rend son stock. reason : "customer" ou "expired".
// sessionClosed : la session Stripe est déjà expirée (webhook checkout.session.expired).
// Si le client a payé entre-temps, la commande est marquée payée au lieu d'être annulée.
const cancelOrder = async (order, reason, { sessionClosed = false } = {}) => {
  if (order.status !== PENDING) return order;

  const sessionId = order.payment?.sessionId;
  if (sessionId && !sessionClosed) {
    const session = await closeSession(sessionId);
    if (session.payment_status === "paid") return markPaid(session);
  }

  const cancelled = await orderModel
    .findOneAndUpdate(
      { _id: order._id, status: PENDING },
      {
        $set: { status: "cancelled", cancelReason: reason, cancelledAt: new Date() },
        $unset: { "payment.checkoutUrl": 1 },
      },
      { new: true }
    )
    .lean();
  if (!cancelled) return orderModel.findById(order._id).lean();
  await releaseStock(allItems(cancelled));
  return cancelled;
};

// Met une commande en attente à jour d'après Stripe : payée, expirée, ou
// toujours ouverte. Sert au retour du client après le paiement, ce qui rend
// le parcours utilisable même si le webhook n'arrive pas (en local par exemple).
const syncOrder = async (order) => {
  if (order.status !== PENDING) return order;

  const sessionId = order.payment?.sessionId;
  if (sessionId) {
    let session;
    try {
      session = await stripe().checkout.sessions.retrieve(sessionId);
    } catch (error) {
      console.error("Stripe : impossible de lire la session", sessionId, error.message);
      return order;
    }
    if (session.payment_status === "paid") return markPaid(session);
    if (session.status === "expired") return cancelOrder(order, "expired", { sessionClosed: true });
  }
  if (order.expiresAt <= new Date()) {
    try {
      return await cancelOrder(order, "expired");
    } catch (error) {
      // Stripe injoignable : la commande reste en attente, le balayage réessaiera.
      if (!(error instanceof HttpError)) throw error;
    }
  }
  return order;
};

// Commande en attente du client, mise à jour d'après Stripe (ou null).
const findPendingOrder = async (customerId) => {
  const pending = await orderModel.findOne({ customerId, status: PENDING }).lean();
  if (!pending) return null;
  const current = await syncOrder(pending);
  return current.status === PENDING ? current : null;
};

// Aperçu de la page « Commander » : panier, montants, dernière adresse utilisée
// et éventuelle commande déjà en attente de paiement.
const checkoutPreview = async (customerId) => {
  const [cart, pendingOrder, lastOrder] = await Promise.all([
    loadCart(customerId),
    findPendingOrder(customerId),
    orderModel.findOne({ customerId }).sort({ createdAt: -1 }).select("shippingAddress").lean(),
  ]);
  return {
    cart,
    summary: summarize(cart),
    lastAddress: lastOrder?.shippingAddress ?? null,
    pendingOrder,
    paymentsEnabled: isPaymentConfigured(),
  };
};

// Passe la commande du panier : renvoie { order, checkoutUrl } (page Stripe).
const createOrder = async (customer, shippingAddress) => {
  if (!isPaymentConfigured()) throw new HttpError(503, PAYMENTS_DISABLED);
  const customerId = customer._id;

  const [pending, cart] = await Promise.all([findPendingOrder(customerId), loadCart(customerId)]);
  if (pending) {
    throw new HttpError(409, "Vous avez déjà une commande en attente de paiement", { orderId: String(pending._id) });
  }
  if (cart.itemCount === 0) throw new HttpError(409, "Votre panier est vide");
  if (!cart.canCheckout) {
    throw new HttpError(409, "Corrigez les quantités signalées dans votre panier avant de commander");
  }

  const percent = commissionPercent();
  const shops = buildShops(cart, percent);
  const { subtotal, shippingFee, total } = summarize(cart);
  let order;
  try {
    order = await orderModel.create({
      customerId,
      currency: currency(),
      commissionPercent: percent,
      shops,
      subtotal,
      shippingFee,
      total,
      shippingAddress,
      expiresAt: new Date(Date.now() + ORDER_LIMITS.PAYMENT_WINDOW_MINUTES * 60_000),
    });
  } catch (error) {
    // Deux demandes simultanées : l'index unique n'en laisse passer qu'une.
    if (error.code === 11000) throw new HttpError(409, "Votre commande est déjà en cours de création");
    throw error;
  }

  const items = allItems(order);
  if (!(await reserveStock(items))) {
    await orderModel.deleteOne({ _id: order._id });
    throw new HttpError(409, "Le stock ou le prix d'un article vient de changer : vérifiez votre panier");
  }

  let session;
  try {
    session = await createCheckoutSession(order, customer);
  } catch (error) {
    console.error("Stripe : création de la page de paiement impossible :", error.message);
    await releaseStock(items);
    await orderModel.deleteOne({ _id: order._id });
    throw new HttpError(503, PAYMENT_UNAVAILABLE);
  }

  const saved = await orderModel
    .findByIdAndUpdate(
      order._id,
      { $set: { "payment.sessionId": session.id, "payment.checkoutUrl": session.url } },
      { new: true }
    )
    .lean();
  return { order: saved, checkoutUrl: session.url };
};

// Balayage périodique (server.js) : annule les commandes dont le délai de
// paiement est dépassé et rend leur stock. Renvoie le nombre de commandes traitées.
const expireStaleOrders = async (limit = 100) => {
  const stale = await orderModel
    .find({ status: PENDING, expiresAt: { $lte: new Date() } })
    .sort({ expiresAt: 1 })
    .limit(limit)
    .lean();
  let settled = 0;
  for (const order of stale) {
    try {
      if ((await syncOrder(order)).status !== PENDING) settled += 1;
    } catch (error) {
      console.error(`Commande ${order._id} : expiration impossible pour l'instant :`, error.message);
    }
  }
  return settled;
};

// Événements Stripe reçus par le webhook (déjà vérifiés par leur signature).
const handleStripeEvent = async (event) => {
  const session = event.data?.object;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await markPaid(session);
      break;
    case "checkout.session.expired": {
      const order = await orderModel.findOne({ "payment.sessionId": session.id }).lean();
      if (order) await cancelOrder(order, "expired", { sessionClosed: true });
      break;
    }
    default:
      break; // Autres événements : ignorés.
  }
};

module.exports = {
  checkoutPreview,
  createOrder,
  cancelOrder,
  syncOrder,
  markPaid,
  expireStaleOrders,
  handleStripeEvent,
  allItems,
  PENDING,
};
