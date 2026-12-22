const { Schema, model } = require("mongoose");

// Deux sortes de conversations :
// - customer_seller : un client et une boutique (une seule par couple) ;
// - admin_seller : le support, entre un vendeur et l'équipe admin (une seule par
//   vendeur, partagée par tous les admins).
const CHAT_KINDS = ["customer_seller", "admin_seller"];
const CHAT_SIDES = ["customer", "seller", "admin"];
const CHAT_LIMITS = { MESSAGE_MAX: 1000, PREVIEW_MAX: 120, LIST_MAX: 50 };

const count = { type: Number, default: 0, min: 0 };

const lastMessageSchema = new Schema(
  {
    text: { type: String, maxlength: CHAT_LIMITS.PREVIEW_MAX },
    senderRole: { type: String, enum: CHAT_SIDES },
    createdAt: Date,
  },
  { _id: false }
);

const conversationSchema = new Schema(
  {
    kind: { type: String, enum: CHAT_KINDS, required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "sellers", required: true },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "customers",
      required() {
        return this.kind === "customer_seller";
      },
    },
    // Aperçu du dernier message, pour la liste des conversations.
    lastMessage: { type: lastMessageSchema, default: null },
    lastMessageAt: { type: Date, default: Date.now },
    // Messages non lus, pour chaque participant.
    unread: {
      type: new Schema({ customer: count, seller: count, admin: count }, { _id: false }),
      default: () => ({}),
    },
  },
  { timestamps: true }
);

// Jamais deux conversations pour le même couple (ou le même vendeur, côté support).
conversationSchema.index(
  { sellerId: 1, customerId: 1 },
  { unique: true, partialFilterExpression: { kind: "customer_seller" } }
);
conversationSchema.index({ sellerId: 1 }, { unique: true, partialFilterExpression: { kind: "admin_seller" } });
// Listes triées par activité récente.
conversationSchema.index({ customerId: 1, lastMessageAt: -1 });
conversationSchema.index({ kind: 1, sellerId: 1, lastMessageAt: -1 });
conversationSchema.index({ kind: 1, lastMessageAt: -1 });

const Conversations = model("conversations", conversationSchema);
module.exports = Conversations;
module.exports.CHAT_KINDS = CHAT_KINDS;
module.exports.CHAT_SIDES = CHAT_SIDES;
module.exports.CHAT_LIMITS = CHAT_LIMITS;
