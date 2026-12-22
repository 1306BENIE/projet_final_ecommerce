const { Schema, model } = require("mongoose");

// Paiement de la commande entière.
// pending_payment : stock réservé, en attente du paiement Stripe ;
// paid : payée (confirmée par Stripe, jamais par le navigateur) ;
// cancelled : annulée par le client, ou délai de paiement dépassé (stock rendu).
const ORDER_STATUSES = ["pending_payment", "paid", "cancelled"];
const CANCEL_REASONS = ["customer", "expired"];

// Préparation, par chaque boutique, de SA partie de la commande (après paiement).
// Chaque étape suit la précédente : pending → processing → shipped → delivered.
const SHOP_STATUSES = ["pending", "processing", "shipped", "delivered"];

const ORDER_LIMITS = Object.freeze({
  NAME_MAX: 80,
  PHONE_MIN: 8,
  PHONE_MAX: 20,
  ADDRESS_MAX: 200,
  PLACE_MAX: 60,
  // Délai pour payer, stock réservé. Stripe impose au moins 30 minutes entre la
  // création de la page de paiement et son expiration : 31 laisse une marge.
  PAYMENT_WINDOW_MINUTES: 31,
});

const isInteger = { validator: Number.isInteger, message: "{PATH} doit être un entier" };
const money = { type: Number, required: true, min: 0, validate: isInteger };

// Copie du produit AU MOMENT de l'achat : la commande ne change pas si le
// vendeur modifie ou supprime ensuite son produit.
const itemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "products", required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, default: "" },
    unitPrice: money, // prix payé (remise déduite), unités mineures
    quantity: { type: Number, required: true, min: 1, validate: isInteger },
    lineTotal: money,
  },
  { _id: false }
);

const shopOrderSchema = new Schema(
  {
    sellerId: { type: Schema.Types.ObjectId, ref: "sellers", required: true },
    shopName: { type: String, required: true },
    items: { type: [itemSchema], required: true },
    subtotal: money,
    shippingFee: money,
    total: money,
    // Part de la plateforme sur le sous-total (taux figé à l'achat). Le vendeur
    // touche total - commission. Absente des commandes passées avant la phase 9 : 0.
    commission: { type: Number, min: 0, default: 0, validate: isInteger },
    status: { type: String, enum: SHOP_STATUSES, default: "pending" },
    statusUpdatedAt: { type: Date },
  },
  { _id: false }
);

const addressSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: ORDER_LIMITS.NAME_MAX },
    phone: { type: String, required: true, trim: true, maxlength: ORDER_LIMITS.PHONE_MAX },
    address: { type: String, required: true, trim: true, maxlength: ORDER_LIMITS.ADDRESS_MAX },
    city: { type: String, required: true, trim: true, maxlength: ORDER_LIMITS.PLACE_MAX },
    region: { type: String, required: true, trim: true, maxlength: ORDER_LIMITS.PLACE_MAX },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "customers", required: true },
    currency: { type: String, required: true },
    // Taux de commission appliqué à cette commande (PLATFORM_COMMISSION_PERCENT au moment de l'achat).
    commissionPercent: { type: Number, min: 0, max: 100 },
    shops: { type: [shopOrderSchema], required: true },
    subtotal: money,
    shippingFee: money,
    total: money,
    shippingAddress: { type: addressSchema, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "pending_payment" },
    // Fin du délai de paiement : passé ce moment, la commande est annulée et le stock rendu.
    expiresAt: { type: Date, required: true },
    payment: {
      sessionId: { type: String },
      checkoutUrl: { type: String }, // page Stripe, pour reprendre un paiement interrompu
      paymentIntentId: { type: String },
      amountReceived: { type: Number },
      paidAt: { type: Date },
    },
    cancelledAt: { type: Date },
    cancelReason: { type: String, enum: CANCEL_REASONS },
  },
  { timestamps: true }
);

// Une seule commande en attente de paiement par client : deux clics sur
// « Payer » (ou deux onglets) ne réservent pas le stock deux fois.
orderSchema.index(
  { customerId: 1 },
  { unique: true, partialFilterExpression: { status: "pending_payment" }, name: "one_pending_order_per_customer" }
);
orderSchema.index({ customerId: 1, createdAt: -1, _id: -1 });
// Commandes d'une boutique (dashboard vendeur).
orderSchema.index({ "shops.sellerId": 1, status: 1, createdAt: -1 });
// Recherche des commandes dont le délai de paiement est dépassé.
orderSchema.index({ status: 1, expiresAt: 1 });
orderSchema.index({ "payment.sessionId": 1 }, { unique: true, partialFilterExpression: { "payment.sessionId": { $type: "string" } } });
// Liste de l'admin.
orderSchema.index({ status: 1, createdAt: -1, _id: -1 });
// Statistiques : ventes datées du paiement (plateforme, puis boutique).
orderSchema.index({ status: 1, "payment.paidAt": 1 });
orderSchema.index({ "shops.sellerId": 1, status: 1, "payment.paidAt": 1 });

const Orders = model("orders", orderSchema);
module.exports = Orders;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.SHOP_STATUSES = SHOP_STATUSES;
module.exports.ORDER_LIMITS = ORDER_LIMITS;
