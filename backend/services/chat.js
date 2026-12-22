const conversationModel = require("../models/conversationModel");
const messageModel = require("../models/messageModel");
const HttpError = require("../utiles/httpError");
const { emitToUser, isOnline } = require("../realtime/socket");

const { CHAT_LIMITS } = conversationModel;

// Participants de chaque sorte de conversation.
const SIDES = { customer_seller: ["customer", "seller"], admin_seller: ["seller", "admin"] };

// Limite d'envoi par expéditeur (contre le spam), comptée en base.
const RATE_LIMIT = { WINDOW_MS: 60 * 1000, MAX: 20 };

const idOf = (value) => String(value?._id ?? value);

// Destinataire « personnel » d'un participant (pour le temps réel).
const sideTarget = (conversation, side) => {
  if (side === "customer") return idOf(conversation.customerId);
  if (side === "seller") return idOf(conversation.sellerId);
  return null; // tous les admins
};

const preview = (text) =>
  text.length > CHAT_LIMITS.PREVIEW_MAX ? `${text.slice(0, CHAT_LIMITS.PREVIEW_MAX - 1)}…` : text;

const toPublicMessage = (message) => ({
  _id: message._id,
  conversationId: message.conversationId,
  senderRole: message.senderRole,
  text: message.text,
  createdAt: message.createdAt,
});

// Ce que chaque participant sait de la conversation (ses propres non-lus).
const summaryFor = (conversation, side) => ({
  _id: conversation._id,
  kind: conversation.kind,
  lastMessage: conversation.lastMessage ?? null,
  lastMessageAt: conversation.lastMessageAt,
  unread: conversation.unread?.[side] ?? 0,
});

const sellerView = (seller) =>
  seller
    ? { _id: seller._id, shopName: seller.shopInfo?.shopName || seller.name || "", shopSlug: seller.shopSlug || "", image: seller.image || "" }
    : null;

// Historique paginé : les `limit` messages précédant `before` (un _id de message),
// renvoyés du plus ancien au plus récent.
const listMessages = async (conversationId, { before, limit }) => {
  if (!conversationId) return { messages: [], hasMore: false };
  const filter = { conversationId, ...(before && { _id: { $lt: before } }) };
  const found = await messageModel.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const hasMore = found.length > limit;
  return { messages: found.slice(0, limit).reverse().map(toPublicMessage), hasMore };
};

// Enregistre le message, met à jour l'aperçu et les non-lus, puis le pousse en
// temps réel à chaque participant (tous ses onglets ; tous les admins).
const sendMessage = async (conversation, sender, text) => {
  const since = new Date(Date.now() - RATE_LIMIT.WINDOW_MS);
  const recent = await messageModel.countDocuments({ senderId: sender.id, createdAt: { $gt: since } });
  if (recent >= RATE_LIMIT.MAX) {
    throw new HttpError(429, "Vous envoyez trop de messages : patientez une minute");
  }

  const message = await messageModel.create({
    conversationId: conversation._id,
    senderRole: sender.role,
    senderId: sender.id,
    text,
  });
  const sides = SIDES[conversation.kind];
  const recipient = sides.find((side) => side !== sender.role);
  const updated = await conversationModel
    .findByIdAndUpdate(
      conversation._id,
      {
        $set: {
          lastMessage: { text: preview(message.text), senderRole: sender.role, createdAt: message.createdAt },
          lastMessageAt: message.createdAt,
          [`unread.${sender.role}`]: 0,
        },
        $inc: { [`unread.${recipient}`]: 1 },
      },
      { new: true }
    )
    .lean();

  const publicMessage = toPublicMessage(message);
  for (const side of sides) {
    emitToUser(side, sideTarget(updated, side), "chat:message", {
      conversation: summaryFor(updated, side),
      message: publicMessage,
    });
  }
  return { message: publicMessage, conversation: updated };
};

// Le participant a lu la conversation : ses non-lus repassent à 0 (et ses autres onglets le savent).
const markRead = async (conversation, side) => {
  if (!conversation) return;
  await conversationModel.updateOne({ _id: conversation._id }, { $set: { [`unread.${side}`]: 0 } });
  emitToUser(side, sideTarget(conversation, side), "chat:read", { conversationId: conversation._id });
};

module.exports = {
  RATE_LIMIT,
  listMessages,
  sendMessage,
  markRead,
  summaryFor,
  sellerView,
  isOnline,
};
