const { z } = require("zod");
const { CART_LIMITS } = require("../models/cartItemModel");
const { loginSchema, sellerRegisterSchema, changePasswordSchema } = require("./authSchemas");

// Mêmes règles que pour les vendeurs (nom, email, mot de passe de 8 caractères minimum).
const customerRegisterSchema = sellerRegisterSchema;
const customerLoginSchema = loginSchema;
const customerPasswordSchema = changePasswordSchema;

const objectId = z
  .string({ error: "Produit invalide" })
  .regex(/^[a-f\d]{24}$/i, { error: "Produit invalide" });

const quantity = z
  .number({ error: "La quantité doit être un nombre" })
  .int({ error: "La quantité doit être un nombre entier" })
  .min(1, { error: "La quantité minimale est 1" })
  .max(CART_LIMITS.QUANTITY_MAX, { error: `La quantité maximale est ${CART_LIMITS.QUANTITY_MAX}` });

// POST /api/customer/cart — la quantité s'ajoute à celle déjà dans le panier.
const addToCartSchema = z.object({ productId: objectId, quantity: quantity.default(1) });

// PUT /api/customer/cart/:productId — nouvelle quantité de la ligne.
const updateCartSchema = z.object({ quantity });

module.exports = {
  customerRegisterSchema,
  customerLoginSchema,
  customerPasswordSchema,
  addToCartSchema,
  updateCartSchema,
};
