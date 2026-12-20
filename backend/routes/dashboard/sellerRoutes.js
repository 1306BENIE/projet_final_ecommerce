const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const validateObjectId = require("../../middleware/validateObjectId");
const { shopInfoSchema, sellerStatusSchema } = require("../../validators/sellerSchemas");
const sellerProfileController = require("../../controllers/dashboard/sellerProfileController");
const adminSellerController = require("../../controllers/dashboard/adminSellerController");

const seller = [authMiddleware, requireRole("seller")];
const admin = [authMiddleware, requireRole("admin")];

// Profil du vendeur connecté (tous statuts : un vendeur en attente complète sa boutique).
router.put("/seller/profile-image", ...seller, sellerProfileController.profile_image_upload);
router.put("/seller/shop-info", ...seller, validate(shopInfoSchema), sellerProfileController.shop_info_update);

// Administration des vendeurs. Le statut n'est modifiable QUE par un admin
// (la référence laissait un vendeur s'activer lui-même).
router.get("/admin/sellers", ...admin, adminSellerController.sellers_get);
router.get("/admin/seller/:id", ...admin, validateObjectId("id"), adminSellerController.seller_get);
router.put(
  "/admin/seller/:id/status",
  ...admin,
  validateObjectId("id"),
  validate(sellerStatusSchema),
  adminSellerController.seller_status_update
);

module.exports = router;
