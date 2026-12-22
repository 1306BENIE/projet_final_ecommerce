const responseReturn = require("../../utiles/response");
const payouts = require("../../services/payouts");

class adminPayoutController {
  // GET /api/admin/payouts?status=pending&page=1&parPage=10
  payouts_get = async (req, res) => {
    const list = await payouts.adminList(req.validQuery);
    return responseReturn(res, 200, list);
  };

  // POST /api/admin/payouts/:id/stripe — virement Stripe Connect.
  pay_stripe = async (req, res) => {
    const payout = await payouts.payWithStripe(req.params.id, req.id);
    return responseReturn(res, 200, { payout, message: "Virement Stripe effectué" });
  };

  // POST /api/admin/payouts/:id/manual { reference } — payé hors application.
  pay_manual = async (req, res) => {
    const payout = await payouts.payManually(req.params.id, req.id, req.body.reference);
    return responseReturn(res, 200, { payout, message: "Demande marquée comme versée" });
  };

  // POST /api/admin/payouts/:id/reject { reason }
  reject = async (req, res) => {
    const payout = await payouts.rejectPayout(req.params.id, req.id, req.body.reason);
    return responseReturn(res, 200, { payout, message: "Demande refusée" });
  };
}

module.exports = new adminPayoutController();
