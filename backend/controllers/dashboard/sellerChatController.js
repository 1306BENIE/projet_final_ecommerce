const conversationModel = require("../../models/conversationModel");
const sellerModel = require("../../models/sellerModel");
const responseReturn = require("../../utiles/response");
const { listMessages, sendMessage, markRead, summaryFor, isOnline } = require("../../services/chat");

const { CHAT_LIMITS } = conversationModel;
const NOT_FOUND = "Conversation introuvable";

const customerView = (customer) =>
  customer ? { _id: customer._id, name: customer.name } : { _id: null, name: "Client supprimé" };

// Conversation client de la boutique connectée (req.id), jamais celle d'un autre vendeur.
const owned = (req) =>
  conversationModel.findOne({ _id: req.params.id, kind: "customer_seller", sellerId: req.id });

const support = (sellerId) => conversationModel.findOne({ kind: "admin_seller", sellerId });

// Messages avec les clients : vendeur actif (requireActiveSeller).
// Support (admin) : tout vendeur, même en attente ou désactivé, pour pouvoir
// demander la validation de son compte ou contester une désactivation.
class sellerChatController {
  // GET /api/seller/chat/conversations
  conversations_get = async (req, res) => {
    const conversations = await conversationModel
      .find({ kind: "customer_seller", sellerId: req.id })
      .sort({ lastMessageAt: -1 })
      .limit(CHAT_LIMITS.LIST_MAX)
      .populate("customerId", "name")
      .lean();
    return responseReturn(res, 200, {
      conversations: conversations.map((c) => ({
        ...summaryFor(c, "seller"),
        customer: customerView(c.customerId),
        online: Boolean(c.customerId) && isOnline(`customer:${c.customerId._id}`),
      })),
    });
  };

  // GET /api/seller/chat/conversations/:id/messages?before=&limit=
  messages_get = async (req, res) => {
    const conversation = await owned(req).lean();
    if (!conversation) return responseReturn(res, 404, { error: NOT_FOUND });
    return responseReturn(res, 200, await listMessages(conversation._id, req.validQuery));
  };

  // POST /api/seller/chat/conversations/:id/messages { text }
  message_post = async (req, res) => {
    const conversation = await owned(req).lean();
    if (!conversation) return responseReturn(res, 404, { error: NOT_FOUND });
    const { message } = await sendMessage(conversation, { role: "seller", id: req.id }, req.body.text);
    return responseReturn(res, 201, { message });
  };

  // PUT /api/seller/chat/conversations/:id/read
  read_put = async (req, res) => {
    const conversation = await owned(req).lean();
    if (!conversation) return responseReturn(res, 404, { error: NOT_FOUND });
    await markRead(conversation, "seller");
    return responseReturn(res, 200, { conversationId: conversation._id, unread: 0 });
  };

  // GET /api/seller/chat/support/messages?before=&limit= — la conversation
  // n'existe qu'après le premier message (conversationId null avant).
  support_get = async (req, res) => {
    const conversation = await support(req.id).lean();
    const page = await listMessages(conversation?._id, req.validQuery);
    return responseReturn(res, 200, {
      conversationId: conversation?._id ?? null,
      unread: conversation?.unread?.seller ?? 0,
      supportOnline: isOnline("admin"),
      ...page,
    });
  };

  // POST /api/seller/chat/support/messages { text }
  support_post = async (req, res) => {
    // authMiddleware ne relit pas le compte : un vendeur supprimé n'écrit plus.
    if (!(await sellerModel.exists({ _id: req.id }))) {
      return responseReturn(res, 401, { error: "Session expirée, veuillez vous reconnecter" });
    }
    const conversation = await conversationModel.findOneAndUpdate(
      { kind: "admin_seller", sellerId: req.id },
      { $setOnInsert: { lastMessageAt: new Date() } },
      { upsert: true, new: true }
    );
    const { message } = await sendMessage(conversation, { role: "seller", id: req.id }, req.body.text);
    return responseReturn(res, 201, { message, conversationId: conversation._id });
  };

  // PUT /api/seller/chat/support/read
  support_read = async (req, res) => {
    const conversation = await support(req.id).lean();
    await markRead(conversation, "seller");
    return responseReturn(res, 200, { conversationId: conversation?._id ?? null, unread: 0 });
  };
}

module.exports = new sellerChatController();
