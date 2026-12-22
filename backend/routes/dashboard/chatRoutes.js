const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const requireActiveSeller = require("../../middleware/requireActiveSeller");
const validate = require("../../middleware/validate");
const validateQuery = require("../../middleware/validateQuery");
const validateObjectId = require("../../middleware/validateObjectId");
const { messageSchema, messageListQuerySchema } = require("../../validators/chatSchemas");
const sellerChatController = require("../../controllers/dashboard/sellerChatController");
const adminChatController = require("../../controllers/dashboard/adminChatController");

const seller = [authMiddleware, requireRole("seller")];
const activeSeller = [...seller, requireActiveSeller];
const admin = [authMiddleware, requireRole("admin")];
const id = validateObjectId("id");
const sellerId = validateObjectId("sellerId");
const page = validateQuery(messageListQuerySchema);
const body = validate(messageSchema);

// Vendeur ↔ clients (boutique active uniquement).
const conversations = "/seller/chat/conversations";
router.get(conversations, ...activeSeller, sellerChatController.conversations_get);
router.get(`${conversations}/:id/messages`, ...activeSeller, id, page, sellerChatController.messages_get);
router.post(`${conversations}/:id/messages`, ...activeSeller, id, body, sellerChatController.message_post);
router.put(`${conversations}/:id/read`, ...activeSeller, id, sellerChatController.read_put);

// Vendeur ↔ support (tout statut : en attente, actif, désactivé).
router.get("/seller/chat/support/messages", ...seller, page, sellerChatController.support_get);
router.post("/seller/chat/support/messages", ...seller, body, sellerChatController.support_post);
router.put("/seller/chat/support/read", ...seller, sellerChatController.support_read);

// Admin ↔ vendeurs.
router.get("/admin/chat/conversations", ...admin, adminChatController.conversations_get);
router.get("/admin/chat/sellers/:sellerId/messages", ...admin, sellerId, page, adminChatController.messages_get);
router.post("/admin/chat/sellers/:sellerId/messages", ...admin, sellerId, body, adminChatController.message_post);
router.put("/admin/chat/sellers/:sellerId/read", ...admin, sellerId, adminChatController.read_put);

module.exports = router;
