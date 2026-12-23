// Les montants arrivent du serveur en unités mineures entières (centimes) :
// la boutique ne fait que les afficher, jamais de calcul de prix côté client.
//
// Devise : VITE_CURRENCY (EUR par défaut), la même que dashboard/.env.
// Pour une devise sans centimes (XOF, XAF...), une unité mineure vaut une unité.
const createFormatter = (currency) => new Intl.NumberFormat("fr-FR", { style: "currency", currency });

const requested = (import.meta.env.VITE_CURRENCY || "EUR").toUpperCase();
let formatter;
try {
  formatter = createFormatter(requested);
} catch {
  // Code devise invalide dans la configuration : on reste lisible plutôt que de planter.
  formatter = createFormatter("EUR");
}

// Code ISO de la devise réellement utilisée (données structurées des produits).
export const CURRENCY = formatter.resolvedOptions().currency;
export const CURRENCY_DIGITS = formatter.resolvedOptions().maximumFractionDigits;
// Nombre d'unités mineures dans une unité (100 pour l'euro, 1 pour le franc CFA).
export const MINOR_FACTOR = 10 ** CURRENCY_DIGITS;

// 12990 → "129,90 €"
export const formatMoney = (minor) => formatter.format(minor / MINOR_FACTOR);
