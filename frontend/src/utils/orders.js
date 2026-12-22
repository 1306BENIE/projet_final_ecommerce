// Libellés et formats des commandes (les statuts viennent du serveur).

export const ORDER_STATUS = {
  pending_payment: { label: "En attente de paiement", tone: "bg-amber-100 text-amber-800" },
  paid: { label: "Payée", tone: "bg-brand-light text-brand-dark" },
  cancelled: { label: "Annulée", tone: "bg-slate-200 text-slate-700" },
};

export const CANCEL_REASON = {
  customer: "Vous avez annulé cette commande.",
  expired: "Le délai de paiement est dépassé : la commande a été annulée.",
};

// Préparation par chaque boutique, dans l'ordre.
export const SHOP_STEPS = [
  { key: "pending", label: "Reçue" },
  { key: "processing", label: "En préparation" },
  { key: "shipped", label: "Expédiée" },
  { key: "delivered", label: "Livrée" },
];
export const shopStepLabel = (status) => SHOP_STEPS.find((step) => step.key === status)?.label ?? status;

// Numéro court et lisible : les 8 derniers caractères de l'identifiant.
export const orderNumber = (id) => String(id).slice(-8).toUpperCase();

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });

// "22 décembre 2026 à 14:05"
export const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : "");
// "14:05"
export const formatTime = (value) => (value ? timeFormat.format(new Date(value)) : "");

// La page de paiement est hébergée par Stripe : on n'y envoie que vers une adresse https.
export const isSafeCheckoutUrl = (url) => typeof url === "string" && url.startsWith("https://");

export const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
