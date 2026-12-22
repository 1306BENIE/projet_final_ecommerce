const conversationModel = require("../../models/conversationModel");
const sellerModel = require("../../models/sellerModel");
const responseReturn = require("../../utiles/response");
const { linkPresence } = require("../../realtime/socket");
const { VISIBLE_SELLER } = require("../../services/storefront");
const { listMessages, sendMessage, markRead, summaryFor, sellerView, isOnline } = require("../../services/chat");

const { CHAT_LIMITS } = conversationModel;
const NOT_FOUND = "Conversation introuvable";
const SELLER_FIELDS = "name shopInfo.shopName shopSlug image";

const view = (conversation, seller) => ({
  ...summaryFor(conversation, "customer"),
  seller: sellerView(seller),
  online: Boolean(seller) && isOnline(`seller:${seller._id}`),
});

// Toutes les routes : client connecté (customerAuth). Il ne voit et n'écrit que
// dans SES conversations : chaque requête filtre sur customerId = req.customer.
const owned = (req) =>
  conversationModel.findOne({ _id: req.params.id, kind: "customer_seller", customerId: req.customer._id });

class chatController {
  // GET /api/customer/chat/conversations — les plus récentes d'abord.
  conversations_get = async (req, res) => {
    const conversations = await conversationModel
      .find({ kind: "customer_seller", customerId: req.customer._id })
      .sort({ lastMessageAt: -1 })
      .limit(CHAT_LIMITS.LIST_MAX)
      .populate("sellerId", SELLER_FIELDS)
      .lean();
    return responseReturn(res, 200, {
      conversations: conversations.map((c) => view(c, c.sellerId)),
    });
  };

  // POST /api/customer/chat/conversations { sellerId } — ouvre (ou retrouve) la
  // conversation avec une boutique visible dans la vitrine.
  conversation_start = async (req, res) => {
    const seller = await sellerModel
      .findOne({ _id: req.body.sellerId, ...VISIBLE_SELLER })
      .select(SELLER_FIELDS)
      .lean();
    if (!seller) return responseReturn(res, 404, { error: "Boutique introuvable" });

    // Upsert sur l'index unique (vendeur, client) : jamais deux conversations.
    const result = await conversationModel.findOneAndUpdate(
      { kind: "customer_seller", sellerId: seller._id, customerId: req.customer._id },
      { $setOnInsert: { lastMessageAt: new Date() } },
      { upsert: true, new: true, includeResultMetadata: true }
    );
    const created = !result.lastErrorObject?.updatedExisting;
    if (created) linkPresence(result.value);
    return responseReturn(res, created ? 201 : 200, { conversation: view(result.value, seller) });
  };

  // GET /api/customer/chat/conversations/:id/messages?before=&limit=
  messages_get = async (req, res) => {
    const conversation = await owned(req).lean();
    if (!conversation) return responseReturn(res, 404, { error: NOT_FOUND });
    return responseReturn(res, 200, await listMessages(conversation._id, req.validQuery));
  };

  // POST /api/customer/chat/conversations/:id/messages { text }
  message_post = async (req, res) => {
    const conversation = await owned(req).lean();
    if (!conversation) return responseReturn(res, 404, { error: NOT_FOUND });
    // L'historique reste lisible, mais une boutique fermée ne reçoit plus de messages.
    if (!(await sellerModel.exists({ _id: conversation.sellerId, ...VISIBLE_SELLER }))) {
      return responseReturn(res, 403, { error: "Cette boutique ne reçoit plus de messages" });
    }
    const { message } = await sendMessage(conversation, { role: "customer", id: req.customer._id }, req.body.text);
    return responseReturn(res, 201, { message });
  };

  // PUT /api/customer/chat/conversations/:id/read
  read_put = async (req, res) => {
    const conversation = await owned(req).lean();
    if (!conversation) return responseReturn(res, 404, { error: NOT_FOUND });
    await markRead(conversation, "customer");
    return responseReturn(res, 200, { conversationId: conversation._id, unread: 0 });
  };
}

module.exports = new chatController();
