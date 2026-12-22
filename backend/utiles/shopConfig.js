// Réglages de la boutique lus dans l'environnement (voir .env.example).
// Lus à chaque appel : les tests peuvent les changer sans recharger l'application.

// Devise des prix, en minuscules pour Stripe (eur, xof...). Doit être la même
// que VITE_CURRENCY de la boutique. Les montants sont en unités mineures
// (centimes pour l'euro, francs pour le franc CFA, qui n'a pas de décimales).
const currency = () => (process.env.CURRENCY || "eur").trim().toLowerCase();

// Frais de livraison par boutique d'une commande, en unités mineures.
const DEFAULT_SHIPPING_FEE = 500;
const shippingFeePerShop = () => {
  const value = Number(process.env.SHIPPING_FEE_PER_SHOP ?? DEFAULT_SHIPPING_FEE);
  return Number.isInteger(value) && value >= 0 ? value : DEFAULT_SHIPPING_FEE;
};

// Adresse publique de la boutique : Stripe y renvoie le client après le paiement.
const shopUrl = () => (process.env.SHOP_URL || "http://localhost:3001").replace(/\/+$/, "");

module.exports = { currency, shippingFeePerShop, shopUrl };
