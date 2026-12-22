const { Schema, model } = require("mongoose");

// Demande de retrait d'un vendeur.
// pending : envoyée, en attente de l'admin (le montant est réservé sur le solde) ;
// paid : versée, par virement Stripe Connect ou payée hors application (manual) ;
// rejected : refusée par l'admin, le montant redevient disponible.
const PAYOUT_STATUSES = ["pending", "paid", "rejected"];
const PAYOUT_METHODS = ["stripe", "manual"];

const PAYOUT_LIMITS = Object.freeze({
  REFERENCE_MIN: 3,
  REFERENCE_MAX: 100,
  REASON_MIN: 5,
  REASON_MAX: 300,
  // Verrou posé pendant un virement Stripe : un second clic (ou un second
  // admin) ne peut pas lancer un autre virement. Au-delà de ce délai, un verrou
  // oublié (serveur arrêté pendant l'appel) peut être repris.
  LOCK_MINUTES: 5,
});

const payoutSchema = new Schema(
  {
    sellerId: { type: Schema.Types.ObjectId, ref: "sellers", required: true },
    // Unités mineures, comme les commandes.
    amount: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger } },
    currency: { type: String, required: true },
    status: { type: String, enum: PAYOUT_STATUSES, default: "pending" },
    method: { type: String, enum: PAYOUT_METHODS },
    // Paiement manuel : référence saisie par l'admin (transaction mobile money, virement...).
    reference: { type: String, trim: true, maxlength: PAYOUT_LIMITS.REFERENCE_MAX },
    stripeTransferId: { type: String },
    rejectReason: { type: String, trim: true, maxlength: PAYOUT_LIMITS.REASON_MAX },
    // Dernier échec d'un virement Stripe (montré à l'admin uniquement).
    failureMessage: { type: String },
    lockedAt: { type: Date },
    processedAt: { type: Date },
    processedBy: { type: Schema.Types.ObjectId, ref: "admins" },
  },
  { timestamps: true }
);

// Une seule demande en attente par vendeur : deux demandes simultanées ne
// peuvent pas réserver deux fois le même solde.
payoutSchema.index(
  { sellerId: 1 },
  { unique: true, partialFilterExpression: { status: "pending" }, name: "one_pending_payout_per_seller" }
);
payoutSchema.index({ sellerId: 1, createdAt: -1, _id: -1 });
payoutSchema.index({ status: 1, createdAt: -1, _id: -1 });

const Payouts = model("payouts", payoutSchema);
module.exports = Payouts;
module.exports.PAYOUT_STATUSES = PAYOUT_STATUSES;
module.exports.PAYOUT_METHODS = PAYOUT_METHODS;
module.exports.PAYOUT_LIMITS = PAYOUT_LIMITS;
