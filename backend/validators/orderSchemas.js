const { z } = require("zod");
const { ORDER_LIMITS: L, ORDER_STATUSES, SHOP_STATUSES } = require("../models/orderModel");
const { intParam } = require("./homeSchemas");

const text = (label, min, max) =>
  z
    .string({ error: `${label} est obligatoire` })
    .trim()
    .min(min, { error: min > 1 ? `${label} : au moins ${min} caractères` : `${label} est obligatoire` })
    .max(max, { error: `${label} : ${max} caractères maximum` });

// Adresse de livraison saisie sur la page « Commander ».
const shippingAddressSchema = z.object({
  fullName: text("Le nom complet", 2, L.NAME_MAX),
  phone: z
    .string({ error: "Le téléphone est obligatoire" })
    .trim()
    .regex(new RegExp(`^\\+?[0-9 ().-]{${L.PHONE_MIN},${L.PHONE_MAX}}$`), {
      error: "Numéro de téléphone invalide",
    }),
  address: text("L'adresse", 5, L.ADDRESS_MAX),
  city: text("La ville", 1, L.PLACE_MAX),
  region: text("La région", 1, L.PLACE_MAX),
});

// POST /api/customer/orders — le contenu vient du panier (serveur), seule
// l'adresse est envoyée par le client.
const createOrderSchema = z.object({ shippingAddress: shippingAddressSchema });

const page = intParam("Page", 1, 1000).default(1);
const parPage = intParam("Commandes par page", 1, 50).default(10);

// GET /api/customer/orders
const customerOrderQuerySchema = z.object({ page, parPage });

// GET /api/seller/orders?status=pending — statut de préparation de SA boutique.
const sellerOrderQuerySchema = z.object({
  status: z.enum(SHOP_STATUSES, { error: "Statut invalide" }).optional(),
  page,
  parPage,
});

// GET /api/admin/orders?status=paid
const adminOrderQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: "Statut invalide" }).optional(),
  page,
  parPage,
});

// PUT /api/seller/orders/:id/status — étape suivante de la préparation.
const shopStatusSchema = z.object({
  status: z.enum(SHOP_STATUSES.slice(1), { error: `Statut invalide (${SHOP_STATUSES.slice(1).join(", ")})` }),
});

module.exports = {
  createOrderSchema,
  customerOrderQuerySchema,
  sellerOrderQuerySchema,
  adminOrderQuerySchema,
  shopStatusSchema,
};
