const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const validateQuery = require("../../middleware/validateQuery");
const validateObjectId = require("../../middleware/validateObjectId");
const { sellerOrderQuerySchema, adminOrderQuerySchema, shopStatusSchema } = require("../../validators/orderSchemas");
const sellerOrderController = require("../../controllers/dashboard/sellerOrderController");
const adminOrderController = require("../../controllers/dashboard/adminOrderController");
const adminReviewController = require("../../controllers/dashboard/adminReviewController");
const { adminReviewQuerySchema } = require("../../validators/reviewSchemas");

const seller = [authMiddleware, requireRole("seller")];
const admin = [authMiddleware, requireRole("admin")];
const id = validateObjectId("id");

// Commandes payées de la boutique du vendeur connecté (sa partie uniquement).
router.get("/seller/orders", ...seller, validateQuery(sellerOrderQuerySchema), sellerOrderController.orders_get);
router.get("/seller/orders/:id", ...seller, id, sellerOrderController.order_get);
router.put(
  "/seller/orders/:id/status",
  ...seller,
  id,
  validate(shopStatusSchema),
  sellerOrderController.order_status_update
);

// Toutes les commandes, en lecture seule.
router.get("/admin/orders", ...admin, validateQuery(adminOrderQuerySchema), adminOrderController.orders_get);
router.get("/admin/orders/:id", ...admin, id, adminOrderController.order_get);

// Modération des avis.
router.get("/admin/reviews", ...admin, validateQuery(adminReviewQuerySchema), adminReviewController.reviews_get);
router.delete("/admin/reviews/:id", ...admin, id, adminReviewController.review_delete);

module.exports = router;
