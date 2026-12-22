const Stripe = require("stripe");

// Client Stripe unique, créé à la première utilisation avec STRIPE_SECRET_KEY.
// La clé ne quitte jamais le serveur : la boutique ne voit que l'adresse de
// la page de paiement hébergée par Stripe (Checkout).
let client = null;

const isPaymentConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);

const stripe = () => {
  if (!client) {
    if (!isPaymentConfigured()) throw new Error("STRIPE_SECRET_KEY manquant");
    client = new Stripe(process.env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 20000 });
  }
  return client;
};

// Tests uniquement : remplace le client (faux Stripe, sans réseau).
const setStripeClient = (fake) => {
  client = fake;
};

const isWebhookConfigured = () => Boolean(process.env.STRIPE_WEBHOOK_SECRET);

// Vérifie qu'un appel du webhook vient bien de Stripe : signature HMAC du corps
// BRUT (octets reçus, avant tout JSON.parse) avec STRIPE_WEBHOOK_SECRET.
// Lève une erreur si la signature est absente, fausse ou trop ancienne (rejeu).
const verifyWebhookEvent = (rawBody, signature) =>
  Stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);

module.exports = { stripe, isPaymentConfigured, isWebhookConfigured, verifyWebhookEvent, setStripeClient };
