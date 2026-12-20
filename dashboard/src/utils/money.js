// Montants : le backend stocke et renvoie des unités mineures entières
// (centimes). Le dashboard convertit à l'affichage et à la saisie, sans jamais
// faire de calcul à virgule flottante sur de l'argent.
//
// Devise configurable : REACT_APP_CURRENCY dans dashboard/.env (EUR par défaut).
// Pour une devise sans centimes (XOF, XAF...), Intl renvoie 0 décimale et une
// unité mineure vaut une unité : 5000 = 5 000 F CFA.
export const CURRENCY = (process.env.REACT_APP_CURRENCY || "EUR").toUpperCase();

const formatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: CURRENCY });
export const CURRENCY_DIGITS = formatter.resolvedOptions().maximumFractionDigits;
const FACTOR = 10 ** CURRENCY_DIGITS;

// 12990 → "129,90 €"
export const formatMoney = (minor) => formatter.format(minor / FACTOR);

// Saisie utilisateur → unités mineures entières, ou null si la saisie est invalide.
// "129,90" | "129.9" | "1 299" → 12990 | 12990 | 129900 ; "12,345" → null (trop de décimales).
export const toMinorUnits = (input) => {
  const normalized = String(input ?? "")
    .replace(/[\s\u00a0\u202f]/g, "")
    .replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > CURRENCY_DIGITS) return null;
  return Number(whole) * FACTOR + Number(fraction.padEnd(CURRENCY_DIGITS, "0") || 0);
};

// Unités mineures → texte pour pré-remplir un champ : 12990 → "129,90".
export const minorToInput = (minor) => {
  const whole = Math.floor(minor / FACTOR);
  if (CURRENCY_DIGITS === 0) return String(whole);
  return `${whole},${String(minor % FACTOR).padStart(CURRENCY_DIGITS, "0")}`;
};

// Prix après remise, arrondi à l'unité mineure (même règle que le futur panier côté serveur).
export const discountedPrice = (minor, discount) => Math.round((minor * (100 - discount)) / 100);
