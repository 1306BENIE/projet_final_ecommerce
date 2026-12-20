const { z } = require("zod");
const { SELLER_LIMITS: L } = require("../models/sellerModel");

const text = (label, min, max) =>
  z
    .string({ error: `${label} est obligatoire` })
    .trim()
    .min(min, { error: min > 1 ? `${label} : au moins ${min} caractères` : `${label} est obligatoire` })
    .max(max, { error: `${label} : ${max} caractères maximum` });

// PUT /api/seller/shop-info — boutique du vendeur connecté
const shopInfoSchema = z.object({
  shopName: text("Le nom de la boutique", L.SHOP_NAME_MIN, L.SHOP_NAME_MAX),
  region: text("La région", 1, L.PLACE_MAX),
  city: text("La ville", 1, L.PLACE_MAX),
  commune: text("La commune", 1, L.PLACE_MAX),
});

// PUT /api/admin/seller/:id/status — décision de l'admin.
// Une désactivation (refus ou suspension) exige un motif : le vendeur le verra.
const sellerStatusSchema = z
  .object({
    status: z.enum(["active", "deactive"], { error: "Statut invalide (active ou deactive)" }),
    reason: z
      .string({ error: "Motif invalide" })
      .trim()
      .max(L.REASON_MAX, { error: `Motif : ${L.REASON_MAX} caractères maximum` })
      .optional(),
  })
  .refine((data) => data.status !== "deactive" || (data.reason?.length ?? 0) >= L.REASON_MIN, {
    error: `Indiquez le motif de la désactivation (au moins ${L.REASON_MIN} caractères)`,
    path: ["reason"],
  });

module.exports = { shopInfoSchema, sellerStatusSchema };
