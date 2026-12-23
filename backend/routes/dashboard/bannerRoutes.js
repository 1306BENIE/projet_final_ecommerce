const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const requireActiveSeller = require("../../middleware/requireActiveSeller");
const validate = require("../../middleware/validate");
const validateQuery = require("../../middleware/validateQuery");
const validateObjectId = require("../../middleware/validateObjectId");
const {
  bannerApproveSchema,
  bannerRejectSchema,
  bannerScheduleSchema,
  adminBannerQuerySchema,
} = require("../../validators/bannerSchemas");
const sellerBannerController = require("../../controllers/dashboard/sellerBannerController");
const adminBannerController = require("../../controllers/dashboard/adminBannerController");

const seller = [authMiddleware, requireRole("seller")];
const admin = [authMiddleware, requireRole("admin")];
const id = validateObjectId("id");

// Vendeur : lecture pour tout statut de compte ; proposer, modifier ou
// supprimer exige un compte validé (comme les produits).
router.get("/seller/banners", ...seller, sellerBannerController.banners_get);
router.post("/seller/banners", ...seller, requireActiveSeller, sellerBannerController.banner_add);
router.put("/seller/banners/:id", ...seller, id, requireActiveSeller, sellerBannerController.banner_update);
router.delete("/seller/banners/:id", ...seller, id, requireActiveSeller, sellerBannerController.banner_delete);

// Admin : validation, programmation, bannières propres.
router.get("/admin/banners", ...admin, validateQuery(adminBannerQuerySchema), adminBannerController.banners_get);
router.post("/admin/banners", ...admin, adminBannerController.banner_add);
router.put("/admin/banners/:id", ...admin, id, adminBannerController.banner_update);
router.post("/admin/banners/:id/approve", ...admin, id, validate(bannerApproveSchema), adminBannerController.approve);
router.post("/admin/banners/:id/reject", ...admin, id, validate(bannerRejectSchema), adminBannerController.reject);
router.put("/admin/banners/:id/schedule", ...admin, id, validate(bannerScheduleSchema), adminBannerController.schedule);
router.delete("/admin/banners/:id", ...admin, id, adminBannerController.banner_delete);

module.exports = router;
