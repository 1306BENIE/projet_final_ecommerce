const express = require("express");
const customerAuthController = require("../../controllers/customer/customerAuthController");
const cartController = require("../../controllers/customer/cartController");
const wishlistController = require("../../controllers/customer/wishlistController");
const orderController = require("../../controllers/customer/orderController");
const reviewController = require("../../controllers/customer/reviewController");
const chatController = require("../../controllers/customer/chatController");
const { reviewSchema } = require("../../validators/reviewSchemas");
const { startConversationSchema, messageSchema, messageListQuerySchema } = require("../../validators/chatSchemas");
const customerAuth = require("../../middleware/customerAuth");
const validate = require("../../middleware/validate");
const validateObjectId = require("../../middleware/validateObjectId");
const validateQuery = require("../../middleware/validateQuery");
const { createOrderSchema, customerOrderQuerySchema } = require("../../validators/orderSchemas");
const {
  customerRegisterSchema,
  customerLoginSchema,
  customerPasswordSchema,
  addToCartSchema,
  updateCartSchema,
} = require("../../validators/customerSchemas");

const router = express.Router();
const productId = validateObjectId("productId");
const orderId = validateObjectId("id");
const conversationId = validateObjectId("id");

// Compte client (boutique). Cookie de session : customerToken.
router.post("/customer/register", validate(customerRegisterSchema), customerAuthController.register);
router.post("/customer/login", validate(customerLoginSchema), customerAuthController.login);
router.post("/customer/logout", customerAuthController.logout);
router.get("/customer/me", customerAuth, customerAuthController.me);
router.put("/customer/password", customerAuth, validate(customerPasswordSchema), customerAuthController.change_password);

// Panier
router.get("/customer/cart", customerAuth, cartController.cart_get);
router.post("/customer/cart", customerAuth, validate(addToCartSchema), cartController.cart_add);
router.put("/customer/cart/:productId", customerAuth, productId, validate(updateCartSchema), cartController.cart_update);
router.delete("/customer/cart/:productId", customerAuth, productId, cartController.cart_remove);

// Liste de souhaits
router.get("/customer/wishlist", customerAuth, wishlistController.wishlist_get);
router.put("/customer/wishlist/:productId", customerAuth, productId, wishlistController.wishlist_add);
router.delete("/customer/wishlist/:productId", customerAuth, productId, wishlistController.wishlist_remove);

// Commandes et paiement (Stripe Checkout)
router.get("/customer/checkout", customerAuth, orderController.checkout_get);
router.post("/customer/orders", customerAuth, validate(createOrderSchema), orderController.order_create);
router.get("/customer/orders", customerAuth, validateQuery(customerOrderQuerySchema), orderController.orders_get);
router.get("/customer/orders/:id", customerAuth, orderId, orderController.order_get);
router.post("/customer/orders/:id/cancel", customerAuth, orderId, orderController.order_cancel);

// Avis (achat vérifié : commande payée contenant le produit)
router.get("/customer/reviews/:productId", customerAuth, productId, reviewController.review_get);
router.put("/customer/reviews/:productId", customerAuth, productId, validate(reviewSchema), reviewController.review_put);
router.delete("/customer/reviews/:productId", customerAuth, productId, reviewController.review_delete);

// Messages avec les boutiques (temps réel : realtime/socket.js)
const chat = "/customer/chat/conversations";
router.get(chat, customerAuth, chatController.conversations_get);
router.post(chat, customerAuth, validate(startConversationSchema), chatController.conversation_start);
router.get(
  `${chat}/:id/messages`,
  customerAuth,
  conversationId,
  validateQuery(messageListQuerySchema),
  chatController.messages_get
);
router.post(`${chat}/:id/messages`, customerAuth, conversationId, validate(messageSchema), chatController.message_post);
router.put(`${chat}/:id/read`, customerAuth, conversationId, chatController.read_put);

module.exports = router;
