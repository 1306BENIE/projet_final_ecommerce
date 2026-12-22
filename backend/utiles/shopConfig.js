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

// Adresse publique du dashboard : Stripe y renvoie le vendeur après la
// création de son compte de versement (Stripe Connect).
const dashboardUrl = () => (process.env.DASHBOARD_URL || "http://localhost:3000").replace(/\/+$/, "");

// Commission de la plateforme, en pourcentage du prix des articles (pas des
// frais de livraison, qui reviennent entièrement au vendeur). Figée dans chaque
// commande au moment de l'achat : changer le taux ne modifie pas le passé.
const DEFAULT_COMMISSION_PERCENT = 10;
const commissionPercent = () => {
  const raw = process.env.PLATFORM_COMMISSION_PERCENT;
  const value = Number(raw ?? DEFAULT_COMMISSION_PERCENT);
  return raw !== "" && Number.isFinite(value) && value >= 0 && value <= 50 ? value : DEFAULT_COMMISSION_PERCENT;
};

// Montant minimum d'une demande de retrait, en unités mineures.
const DEFAULT_PAYOUT_MIN = 1000;
const payoutMinAmount = () => {
  const value = Number(process.env.PAYOUT_MIN_AMOUNT ?? DEFAULT_PAYOUT_MIN);
  return Number.isInteger(value) && value >= 1 ? value : DEFAULT_PAYOUT_MIN;
};

// Fuseau horaire des statistiques : une vente de 23 h 30 compte pour le bon
// jour et la bonne heure. Nom IANA (Africa/Abidjan, Europe/Paris...).
const DEFAULT_TIMEZONE = "Africa/Abidjan";
const analyticsTimezone = () => {
  const value = (process.env.ANALYTICS_TIMEZONE || DEFAULT_TIMEZONE).trim();
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIMEZONE;
  }
};

module.exports = {
  currency,
  shippingFeePerShop,
  shopUrl,
  dashboardUrl,
  commissionPercent,
  payoutMinAmount,
  analyticsTimezone,
};
