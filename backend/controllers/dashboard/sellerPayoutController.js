const responseReturn = require("../../utiles/response");
const payouts = require("../../services/payouts");

// Routes : authMiddleware + requireRole("seller"), sans requireActiveSeller :
// un vendeur suspendu garde le droit de retirer l'argent déjà gagné.
class sellerPayoutController {
  // GET /api/seller/payouts?page=1&parPage=10
  overview_get = async (req, res) => {
    const overview = await payouts.sellerOverview(req.id, req.validQuery);
    return responseReturn(res, 200, overview);
  };

  // POST /api/seller/payouts { amount }
  payout_request = async (req, res) => {
    const payout = await payouts.requestPayout(req.id, req.body.amount);
    const balance = await payouts.balanceOf(req.id);
    return responseReturn(res, 201, { payout, balance, message: "Demande de retrait envoyée" });
  };

  // POST /api/seller/payouts/stripe/onboarding → { url } du formulaire Stripe.
  stripe_onboarding = async (req, res) => {
    const { url } = await payouts.startOnboarding(req.id);
    return responseReturn(res, 200, { url });
  };

  // POST /api/seller/payouts/stripe/refresh — au retour du formulaire Stripe.
  stripe_refresh = async (req, res) => {
    const stripe = await payouts.syncAccount(req.id);
    return responseReturn(res, 200, { stripe });
  };
}

module.exports = new sellerPayoutController();
