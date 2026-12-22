const conversationModel = require("../../models/conversationModel");
const sellerModel = require("../../models/sellerModel");
const responseReturn = require("../../utiles/response");
const { listMessages, sendMessage, markRead, summaryFor, isOnline } = require("../../services/chat");

const { CHAT_LIMITS } = conversationModel;
const SELLER_FIELDS = "name email image status shopInfo.shopName";

const sellerView = (seller) =>
  seller
    ? {
        _id: seller._id,
        name: seller.name,
        email: seller.email,
        image: seller.image || "",
        status: seller.status,
        shopName: seller.shopInfo?.shopName || "",
      }
    : null;

const support = (sellerId) => conversationModel.findOne({ kind: "admin_seller", sellerId });

// Support vendeurs : une conversation par vendeur, partagée par tous les admins.
// L'admin peut écrire le premier à n'importe quel vendeur (bouton « Contacter »).
class adminChatController {
  // GET /api/admin/chat/conversations — les plus récentes d'abord.
  conversations_get = async (req, res) => {
    const conversations = await conversationModel
      .find({ kind: "admin_seller" })
      .sort({ lastMessageAt: -1 })
      .limit(CHAT_LIMITS.LIST_MAX)
      .populate("sellerId", SELLER_FIELDS)
      .lean();
    return responseReturn(res, 200, {
      conversations: conversations
        .filter((c) => c.sellerId)
        .map((c) => ({
          ...summaryFor(c, "admin"),
          seller: sellerView(c.sellerId),
          online: isOnline(`seller:${c.sellerId._id}`),
        })),
    });
  };

  // GET /api/admin/chat/sellers/:sellerId/messages?before=&limit=
  messages_get = async (req, res) => {
    const seller = await sellerModel.findById(req.params.sellerId).select(SELLER_FIELDS).lean();
    if (!seller) return responseReturn(res, 404, { error: "Vendeur introuvable" });
    const conversation = await support(seller._id).lean();
    const page = await listMessages(conversation?._id, req.validQuery);
    return responseReturn(res, 200, {
      seller: sellerView(seller),
      online: isOnline(`seller:${seller._id}`),
      conversationId: conversation?._id ?? null,
      unread: conversation?.unread?.admin ?? 0,
      ...page,
    });
  };

  // POST /api/admin/chat/sellers/:sellerId/messages { text }
  message_post = async (req, res) => {
    if (!(await sellerModel.exists({ _id: req.params.sellerId }))) {
      return responseReturn(res, 404, { error: "Vendeur introuvable" });
    }
    const conversation = await conversationModel.findOneAndUpdate(
      { kind: "admin_seller", sellerId: req.params.sellerId },
      { $setOnInsert: { lastMessageAt: new Date() } },
      { upsert: true, new: true }
    );
    const { message } = await sendMessage(conversation, { role: "admin", id: req.id }, req.body.text);
    return responseReturn(res, 201, { message, conversationId: conversation._id });
  };

  // PUT /api/admin/chat/sellers/:sellerId/read
  read_put = async (req, res) => {
    const conversation = await support(req.params.sellerId).lean();
    await markRead(conversation, "admin");
    return responseReturn(res, 200, { conversationId: conversation?._id ?? null, unread: 0 });
  };
}

module.exports = new adminChatController();
