const orderModel = require("../../models/orderModel");
const responseReturn = require("../../utiles/response");

const toAdminOrder = (order) => ({
  _id: order._id,
  status: order.status,
  currency: order.currency,
  customer: order.customerId
    ? { _id: order.customerId._id, name: order.customerId.name, email: order.customerId.email }
    : null,
  shops: order.shops,
  subtotal: order.subtotal,
  shippingFee: order.shippingFee,
  total: order.total,
  shippingAddress: order.shippingAddress,
  createdAt: order.createdAt,
  expiresAt: order.expiresAt,
  cancelledAt: order.cancelledAt ?? null,
  cancelReason: order.cancelReason ?? null,
  // Référence du paiement, pour le retrouver dans le tableau de bord Stripe.
  payment: {
    paidAt: order.payment?.paidAt ?? null,
    amountReceived: order.payment?.amountReceived ?? null,
    paymentIntentId: order.payment?.paymentIntentId ?? null,
  },
});

// Suivi des commandes par l'administrateur, en lecture seule.
// Routes : authMiddleware + requireRole("admin").
class adminOrderController {
  // GET /api/admin/orders?status=paid&page=1&parPage=10
  orders_get = async (req, res) => {
    const { status, page, parPage } = req.validQuery;
    const filter = status ? { status } : {};
    const [orders, totalOrder] = await Promise.all([
      orderModel
        .find(filter)
        .select("-shops.items -payment.checkoutUrl -payment.sessionId")
        .populate("customerId", "name email")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage)
        .lean(),
      orderModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, { orders: orders.map(toAdminOrder), totalOrder });
  };

  // GET /api/admin/orders/:id
  order_get = async (req, res) => {
    const order = await orderModel.findById(req.params.id).populate("customerId", "name email").lean();
    if (!order) return responseReturn(res, 404, { error: "Commande introuvable" });
    return responseReturn(res, 200, { order: toAdminOrder(order) });
  };
}

module.exports = new adminOrderController();
