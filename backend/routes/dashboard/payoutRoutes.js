const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const validateQuery = require("../../middleware/validateQuery");
const validateObjectId = require("../../middleware/validateObjectId");
const {
  payoutRequestSchema,
  manualPayoutSchema,
  rejectPayoutSchema,
  sellerPayoutQuerySchema,
  adminPayoutQuerySchema,
} = require("../../validators/payoutSchemas");
const sellerPayoutController = require("../../controllers/dashboard/sellerPayoutController");
const adminPayoutController = require("../../controllers/dashboard/adminPayoutController");

const seller = [authMiddleware, requireRole("seller")];
const admin = [authMiddleware, requireRole("admin")];
const id = validateObjectId("id");

// Vendeur : solde, demandes de retrait, compte de versement Stripe Connect.
router.get("/seller/payouts", ...seller, validateQuery(sellerPayoutQuerySchema), sellerPayoutController.overview_get);
router.post("/seller/payouts", ...seller, validate(payoutRequestSchema), sellerPayoutController.payout_request);
router.post("/seller/payouts/stripe/onboarding", ...seller, sellerPayoutController.stripe_onboarding);
router.post("/seller/payouts/stripe/refresh", ...seller, sellerPayoutController.stripe_refresh);

// Admin : traitement des demandes.
router.get("/admin/payouts", ...admin, validateQuery(adminPayoutQuerySchema), adminPayoutController.payouts_get);
router.post("/admin/payouts/:id/stripe", ...admin, id, adminPayoutController.pay_stripe);
router.post("/admin/payouts/:id/manual", ...admin, id, validate(manualPayoutSchema), adminPayoutController.pay_manual);
router.post("/admin/payouts/:id/reject", ...admin, id, validate(rejectPayoutSchema), adminPayoutController.reject);

module.exports = router;
