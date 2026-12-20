// Libellés et couleurs des statuts vendeur, partagés par les écrans admin et vendeur.
export const SELLER_STATUS = {
  pending: { label: "En attente", badge: "bg-yellow-500 text-black" },
  active: { label: "Actif", badge: "bg-green-600 text-white" },
  deactive: { label: "Désactivé", badge: "bg-red-600 text-white" },
};

export const statusLabel = (status) => SELLER_STATUS[status]?.label || status;

// "2026-12-20T10:00:00Z" → "20/12/2026"
export const formatDate = (value) => (value ? new Date(value).toLocaleDateString("fr-FR") : "—");

// Avatar par défaut quand le vendeur n'a pas encore de photo.
export const DEFAULT_SELLER_AVATAR = "/images/user.png";
