const { Types } = require("mongoose");
const orderModel = require("../../models/orderModel");
const responseReturn = require("../../utiles/response");

const { SHOP_STATUSES } = orderModel;
const NOT_FOUND = "Commande introuvable";

const STATUS_LABELS = {
  pending: "en attente",
  processing: "en préparation",
  shipped: "expédiée",
  delivered: "livrée",
};

// Un vendeur ne voit que les commandes PAYÉES qui contiennent sa boutique, et
// seulement SA partie (projection $elemMatch : les articles des autres
// boutiques de la même commande ne quittent jamais la base).
const sellerFilter = (sellerId, extra = {}) => ({
  status: "paid",
  shops: { $elemMatch: { sellerId, ...extra } },
});
const sellerProjection = (sellerId) => ({
  shops: { $elemMatch: { sellerId } },
  currency: 1,
  shippingAddress: 1,
  createdAt: 1,
  "payment.paidAt": 1,
});

const toSellerOrder = (order) => {
  const [shop] = order.shops;
  return {
    _id: order._id,
    currency: order.currency,
    createdAt: order.createdAt,
    paidAt: order.payment?.paidAt ?? null,
    shippingAddress: order.shippingAddress,
    items: shop.items,
    itemCount: shop.items.reduce((total, item) => total + item.quantity, 0),
    subtotal: shop.subtotal,
    shippingFee: shop.shippingFee,
    total: shop.total,
    // Part de la plateforme et gain du vendeur sur cette commande.
    commission: shop.commission ?? 0,
    earning: shop.total - (shop.commission ?? 0),
    status: shop.status,
    statusUpdatedAt: shop.statusUpdatedAt ?? null,
  };
};

const findSellerOrder = (orderId, sellerId) =>
  orderModel.findOne({ _id: orderId, ...sellerFilter(sellerId) }).select(sellerProjection(sellerId)).lean();

// Routes : authMiddleware + requireRole("seller"). Volontairement SANS
// requireActiveSeller : un vendeur suspendu doit encore pouvoir expédier les
// commandes déjà payées par ses clients.
class sellerOrderController {
  // GET /api/seller/orders?status=pending&page=1&parPage=10
  orders_get = async (req, res) => {
    const { status, page, parPage } = req.validQuery;
    const sellerId = new Types.ObjectId(String(req.id));
    const filter = sellerFilter(sellerId, status ? { status } : {});
    const [orders, totalOrder] = await Promise.all([
      orderModel
        .find(filter)
        .select(sellerProjection(sellerId))
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage)
        .lean(),
      orderModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, { orders: orders.map(toSellerOrder), totalOrder });
  };

  // GET /api/seller/orders/:id
  order_get = async (req, res) => {
    const order = await findSellerOrder(req.params.id, new Types.ObjectId(String(req.id)));
    if (!order) return responseReturn(res, 404, { error: NOT_FOUND });
    return responseReturn(res, 200, { order: toSellerOrder(order) });
  };

  // PUT /api/seller/orders/:id/status { status } — la préparation avance
  // toujours (pending → processing → shipped → delivered), sans retour en arrière.
  order_status_update = async (req, res) => {
    const { status } = req.body;
    const sellerId = new Types.ObjectId(String(req.id));
    const earlier = SHOP_STATUSES.slice(0, SHOP_STATUSES.indexOf(status));

    // Mise à jour conditionnelle : l'opérateur positionnel « $ » vise la partie
    // de CE vendeur, et seulement si elle est à une étape antérieure.
    const { modifiedCount } = await orderModel.updateOne(
      { _id: req.params.id, ...sellerFilter(sellerId, { status: { $in: earlier } }) },
      { $set: { "shops.$.status": status, "shops.$.statusUpdatedAt": new Date() } }
    );

    const order = await findSellerOrder(req.params.id, sellerId);
    if (!order) return responseReturn(res, 404, { error: NOT_FOUND });
    if (!modifiedCount) {
      return responseReturn(res, 409, {
        error: `Cette commande est déjà ${STATUS_LABELS[order.shops[0].status]}`,
        order: toSellerOrder(order),
      });
    }
    return responseReturn(res, 200, {
      message: `Commande marquée ${STATUS_LABELS[status]}`,
      order: toSellerOrder(order),
    });
  };
}

module.exports = new sellerOrderController();
