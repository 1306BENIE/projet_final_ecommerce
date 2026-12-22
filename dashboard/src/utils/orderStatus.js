// Libellés et couleurs des statuts de commande, partagés par les écrans admin et vendeur.

// Paiement de la commande entière (confirmé par Stripe, côté serveur).
export const ORDER_STATUS = {
  pending_payment: { label: "En attente de paiement", badge: "bg-yellow-500 text-black" },
  paid: { label: "Payée", badge: "bg-green-600 text-white" },
  cancelled: { label: "Annulée", badge: "bg-slate-600 text-white" },
};

// Préparation de la partie d'une boutique, dans l'ordre.
export const SHOP_STATUS = {
  pending: { label: "À préparer", badge: "bg-yellow-500 text-black" },
  processing: { label: "En préparation", badge: "bg-sky-600 text-white" },
  shipped: { label: "Expédiée", badge: "bg-indigo-800 text-white" },
  delivered: { label: "Livrée", badge: "bg-green-600 text-white" },
};

// Étapes que le vendeur peut atteindre depuis chaque statut (jamais de retour en arrière).
export const NEXT_STEPS = {
  pending: [
    { status: "processing", label: "Commencer la préparation", confirm: "Le client verra « En préparation »." },
    { status: "shipped", label: "Marquer expédiée", confirm: "Le colis a-t-il bien été remis au livreur ?" },
  ],
  processing: [{ status: "shipped", label: "Marquer expédiée", confirm: "Le colis a-t-il bien été remis au livreur ?" }],
  shipped: [{ status: "delivered", label: "Marquer livrée", confirm: "Le client a-t-il bien reçu sa commande ?" }],
  delivered: [],
};

export const CANCEL_REASON = {
  customer: "Annulée par le client",
  expired: "Délai de paiement dépassé",
};

// Numéro court, le même que celui affiché au client dans la boutique.
export const orderNumber = (id) => String(id).slice(-8).toUpperCase();

// "22/12/2026 14:05"
export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—";
