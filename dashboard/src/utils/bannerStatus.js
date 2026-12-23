import { dayLabel } from "./analytics";

// Mêmes limites que le backend (backend/models/bannerModel.js) : refuser tôt
// évite un envoi inutile, mais le serveur reste seul juge.
export const BANNER_LIMITS = Object.freeze({
  TITLE_MIN: 3,
  TITLE_MAX: 80,
  REASON_MIN: 5,
  REASON_MAX: 300,
  POSITION_MAX: 999,
  POSITION_DEFAULT: 100,
});

// Format de recadrage appliqué par le serveur (Cloudinary).
export const BANNER_SIZE = Object.freeze({ width: 1600, height: 600 });

export const BANNER_STATUS = {
  pending: { label: "En attente", badge: "bg-yellow-500 text-black" },
  approved: { label: "Approuvée", badge: "bg-green-600 text-white" },
  rejected: { label: "Refusée", badge: "bg-slate-600 text-white" },
};

const DIFFUSION = { live: "En ligne", scheduled: "Programmée", ended: "Terminée" };

const SHOP_URL = (process.env.REACT_APP_SHOP_URL || "http://localhost:3001").replace(/\/$/, "");

// « En ligne · jusqu'au 31 déc. 2026 », « Programmée · du 1 janv. au 15 janv. 2027 »...
export const diffusionLabel = (banner) => {
  if (banner.status !== "approved") return "";
  const { startsOn, endsOn } = banner;
  let window = "sans date de fin";
  if (startsOn && endsOn) window = `du ${dayLabel(startsOn)} au ${dayLabel(endsOn)}`;
  else if (startsOn) window = `à partir du ${dayLabel(startsOn)}`;
  else if (endsOn) window = `jusqu'au ${dayLabel(endsOn)}`;
  return `${DIFFUSION[banner.diffusion] || ""} · ${window}`;
};

// Destination d'un clic sur la bannière (cible peuplée par l'API).
export const targetLabel = ({ target }) => {
  if (target?.kind === "catalog") return "Tout le catalogue";
  if (target?.kind === "category") return `Catégorie : ${target.categoryId?.name || "supprimée"}`;
  return `Produit : ${target?.productId?.name || "supprimé"}`;
};

// Adresse de la destination dans la boutique, pour vérifier le lien.
export const targetUrl = ({ target }) => {
  if (target?.kind === "catalog") return `${SHOP_URL}/shop`;
  if (target?.kind === "category" && target.categoryId?.slug) {
    return `${SHOP_URL}/shop?category=${encodeURIComponent(target.categoryId.slug)}`;
  }
  if (target?.kind === "product" && target.productId?.slug) {
    return `${SHOP_URL}/product/${encodeURIComponent(target.productId.slug)}`;
  }
  return null;
};
