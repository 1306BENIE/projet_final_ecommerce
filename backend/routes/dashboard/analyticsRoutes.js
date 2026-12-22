const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const validateQuery = require("../../middleware/validateQuery");
const { analyticsQuerySchema } = require("../../validators/analyticsSchemas");
const analyticsController = require("../../controllers/dashboard/analyticsController");

const query = validateQuery(analyticsQuerySchema);

router.get("/admin/analytics", authMiddleware, requireRole("admin"), query, analyticsController.admin_get);
router.get("/seller/analytics", authMiddleware, requireRole("seller"), query, analyticsController.seller_get);

module.exports = router;
