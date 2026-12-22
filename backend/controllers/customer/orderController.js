const orderModel = require("../../models/orderModel");
const responseReturn = require("../../utiles/response");
const { checkoutPreview, createOrder, cancelOrder, syncOrder, allItems, PENDING } = require("../../services/orders");

const NOT_FOUND = "Commande introuvable";

const itemCount = (order) => allItems(order).reduce((total, item) => total + item.quantity, 0);

// Commande vue par son client : sans les identifiants Stripe internes.
// L'adresse de la page de paiement n'est donnée que tant qu'elle peut servir.
const toCustomerOrder = (order) => ({
  _id: order._id,
  status: order.status,
  currency: order.currency,
  shops: order.shops.map((shop) => ({
    sellerId: shop.sellerId,
    shopName: shop.shopName,
    items: shop.items,
    subtotal: shop.subtotal,
    shippingFee: shop.shippingFee,
    total: shop.total,
    status: shop.status,
    statusUpdatedAt: shop.statusUpdatedAt ?? null,
  })),
  itemCount: itemCount(order),
  subtotal: order.subtotal,
  shippingFee: order.shippingFee,
  total: order.total,
  shippingAddress: order.shippingAddress,
  createdAt: order.createdAt,
  paidAt: order.payment?.paidAt ?? null,
  cancelledAt: order.cancelledAt ?? null,
  cancelReason: order.cancelReason ?? null,
  ...(order.status === PENDING && { expiresAt: order.expiresAt, checkoutUrl: order.payment?.checkoutUrl ?? null }),
});

// Ligne de la liste « Mes commandes ».
const toSummary = (order) => ({
  _id: order._id,
  status: order.status,
  currency: order.currency,
  total: order.total,
  itemCount: itemCount(order),
  createdAt: order.createdAt,
  shops: order.shops.map((shop) => ({ shopName: shop.shopName, status: shop.status })),
  images: allItems(order)
    .map((item) => item.image)
    .filter(Boolean)
    .slice(0, 4),
});

// Toutes les routes : client connecté (customerAuth). Une commande n'est
// jamais lue sans le filtre customerId : un client ne voit que les siennes
// (404 pour celles des autres, sans dire qu'elles existent).
class orderController {
  // GET /api/customer/checkout — aperçu de la page « Commander ».
  checkout_get = async (req, res) => {
    const preview = await checkoutPreview(req.customer._id);
    return responseReturn(res, 200, {
      ...preview,
      pendingOrder: preview.pendingOrder && toCustomerOrder(preview.pendingOrder),
    });
  };

  // POST /api/customer/orders { shippingAddress } → { order, checkoutUrl }
  order_create = async (req, res) => {
    const { order, checkoutUrl } = await createOrder(req.customer, req.body.shippingAddress);
    return responseReturn(res, 201, { order: toCustomerOrder(order), checkoutUrl });
  };

  // GET /api/customer/orders?page=1&parPage=10
  orders_get = async (req, res) => {
    const { page, parPage } = req.validQuery;
    const filter = { customerId: req.customer._id };
    const [orders, totalOrder] = await Promise.all([
      orderModel
        .find(filter)
        .select("status currency total createdAt shops.shopName shops.status shops.items.image shops.items.quantity")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage)
        .lean(),
      orderModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, { orders: orders.map(toSummary), totalOrder });
  };

  // GET /api/customer/orders/:id — relit Stripe si la commande attend son
  // paiement (retour du client depuis la page de paiement).
  order_get = async (req, res) => {
    const order = await orderModel.findOne({ _id: req.params.id, customerId: req.customer._id }).lean();
    if (!order) return responseReturn(res, 404, { error: NOT_FOUND });
    return responseReturn(res, 200, { order: toCustomerOrder(await syncOrder(order)) });
  };

  // POST /api/customer/orders/:id/cancel — seulement avant le paiement.
  order_cancel = async (req, res) => {
    const order = await orderModel.findOne({ _id: req.params.id, customerId: req.customer._id }).lean();
    if (!order) return responseReturn(res, 404, { error: NOT_FOUND });
    if (order.status !== PENDING) {
      return responseReturn(res, 409, {
        error: order.status === "paid" ? "Cette commande est déjà payée" : "Cette commande est déjà annulée",
      });
    }
    const result = await cancelOrder(order, "customer");
    // Payée au dernier moment (entre l'affichage et le clic) : elle n'est pas annulée.
    if (result.status === "paid") {
      return responseReturn(res, 409, { error: "Cette commande vient d'être payée", order: toCustomerOrder(result) });
    }
    return responseReturn(res, 200, { message: "Commande annulée", order: toCustomerOrder(result) });
  };
}

module.exports = new orderController();
