const responseReturn = require("../utiles/response");
const { isWebhookConfigured, verifyWebhookEvent } = require("../services/payments");
const { handleStripeEvent } = require("../services/orders");

class paymentController {
  // POST /api/payments/webhook — appelé par Stripe, pas par le navigateur.
  // Le corps est reçu BRUT (express.raw dans app.js) : la signature porte sur
  // les octets exacts envoyés par Stripe.
  webhook = async (req, res) => {
    if (!isWebhookConfigured()) return responseReturn(res, 503, { error: "Webhook non configuré" });

    let event;
    try {
      event = verifyWebhookEvent(req.body, req.headers["stripe-signature"]);
    } catch {
      return responseReturn(res, 400, { error: "Signature invalide" });
    }

    // En cas d'erreur (base injoignable...), la réponse 500 fait renvoyer
    // l'événement par Stripe plus tard : le traitement est idempotent.
    await handleStripeEvent(event);
    return responseReturn(res, 200, { received: true });
  };
}

module.exports = new paymentController();
