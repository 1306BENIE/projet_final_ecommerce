const { z } = require("zod");
const { PRODUCT_LIMITS: L } = require("../models/productModel");

// Paramètres d'URL de la vitrine. Tout arrive en chaîne ; un paramètre répété
// (?q=a&q=b) arrive en tableau et est refusé.

// Entier écrit en chiffres uniquement ("12"), borné. Absent → valeur par défaut.
const intParam = (label, min, max) =>
  z
    .string({ error: `${label} : nombre entier attendu` })
    .regex(/^\d+$/, { error: `${label} : nombre entier attendu` })
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(min, { error: `${label} : minimum ${min}` })
        .max(max, { error: `${label} : maximum ${max}` })
    );

const SORTS = ["newest", "price-asc", "price-desc", "rating"];

const productQuerySchema = z
  .object({
    // Slug de catégorie : "chaussures-homme".
    category: z
      .string({ error: "Catégorie invalide" })
      .trim()
      .max(80, { error: "Catégorie invalide" })
      .regex(/^[a-z0-9-]*$/, { error: "Catégorie invalide" })
      .optional(),
    q: z.string({ error: "Recherche invalide" }).trim().max(100, { error: "Recherche trop longue" }).optional(),
    // Prix payé (après remise), en unités mineures.
    minPrice: intParam("Prix minimum", 0, L.PRICE_MAX).optional(),
    maxPrice: intParam("Prix maximum", 0, L.PRICE_MAX).optional(),
    // « 4 étoiles et plus »
    rating: intParam("Note", 1, 5).optional(),
    sort: z.enum(SORTS, { error: "Tri invalide" }).default("newest"),
    page: intParam("Page", 1, 1000).default(1),
    parPage: intParam("Produits par page", 1, 50).default(12),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    error: "Le prix minimum doit être inférieur ou égal au prix maximum",
  });

// Slug public d'un produit : "basket-running-3fa9c21b".
const productSlugSchema = z.string().regex(/^[a-z0-9-]{1,100}$/);

module.exports = { productQuerySchema, productSlugSchema, SORTS, intParam };
