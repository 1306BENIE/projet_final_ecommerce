const { z } = require("zod");
const { PAYOUT_LIMITS: L, PAYOUT_STATUSES } = require("../models/payoutModel");
const { intParam } = require("./homeSchemas");

const text = (label, min, max) =>
  z
    .string({ error: `${label} est obligatoire` })
    .trim()
    .min(min, { error: `${label} : au moins ${min} caractères` })
    .max(max, { error: `${label} : ${max} caractères maximum` });

// POST /api/seller/payouts — montant en unités mineures (centimes, francs CFA).
const payoutRequestSchema = z.object({
  amount: z
    .number({ error: "Le montant est obligatoire" })
    .int({ error: "Le montant doit être un nombre entier d'unités" })
    .positive({ error: "Le montant doit être positif" })
    .max(1_000_000_000_000, { error: "Montant trop élevé" }),
});

// POST /api/admin/payouts/:id/manual — paiement fait hors application.
const manualPayoutSchema = z.object({
  reference: text("La référence du paiement", L.REFERENCE_MIN, L.REFERENCE_MAX),
});

// POST /api/admin/payouts/:id/reject
const rejectPayoutSchema = z.object({
  reason: text("Le motif du refus", L.REASON_MIN, L.REASON_MAX),
});

const page = intParam("Page", 1, 1000).default(1);
const parPage = intParam("Demandes par page", 1, 50).default(10);

// GET /api/seller/payouts
const sellerPayoutQuerySchema = z.object({ page, parPage });

// GET /api/admin/payouts?status=pending
const adminPayoutQuerySchema = z.object({
  status: z.enum(PAYOUT_STATUSES, { error: "Statut invalide" }).optional(),
  page,
  parPage,
});

module.exports = {
  payoutRequestSchema,
  manualPayoutSchema,
  rejectPayoutSchema,
  sellerPayoutQuerySchema,
  adminPayoutQuerySchema,
};
