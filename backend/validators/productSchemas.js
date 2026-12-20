const { z } = require("zod");
const { isObjectIdOrHexString } = require("mongoose");
const { PRODUCT_LIMITS: L } = require("../models/productModel");

// Les formulaires multipart envoient des chaînes ("1500"), le JSON des nombres
// (1500) : on accepte les deux, mais uniquement des entiers écrits en chiffres.
// "", "12.5", "1e3", "abc" ou " " sont refusés (z.coerce transformerait "" en 0).
const integer = (label, min, max) =>
  z
    .union([z.number(), z.string().trim().regex(/^-?\d+$/).transform(Number)], {
      error: `${label} : nombre entier attendu`,
    })
    .pipe(
      z
        .number()
        .int({ error: `${label} : nombre entier attendu` })
        .min(min, { error: `${label} : minimum ${min}` })
        .max(max, { error: `${label} : maximum ${max}` })
    );

const text = (label, max) =>
  z
    .string({ error: `${label} est obligatoire` })
    .trim()
    .min(1, { error: `${label} est obligatoire` })
    .max(max, { error: `${label} : ${max} caractères maximum` });

const productFieldsSchema = z.object({
  name: text("Le nom", L.NAME_MAX).min(2, { error: "Le nom doit contenir au moins 2 caractères" }),
  brand: text("La marque", L.BRAND_MAX),
  categoryId: z
    .string({ error: "La catégorie est obligatoire" })
    .refine(isObjectIdOrHexString, { error: "Catégorie invalide" }),
  description: text("La description", L.DESCRIPTION_MAX),
  // Prix en unités mineures (centimes), calculé par le dashboard à partir du prix saisi.
  price: integer("Le prix", L.PRICE_MIN, L.PRICE_MAX),
  discount: integer("La remise", 0, L.DISCOUNT_MAX).default(0),
  stock: integer("Le stock", 0, L.STOCK_MAX),
});

// Pas de propriété inconnue : sellerId, images, rating... ne peuvent pas être
// injectés par le client (zod les ignore et ne les renvoie pas).
module.exports = { productFieldsSchema };
