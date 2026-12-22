const { Schema, model } = require("mongoose");

// Limites partagées avec la validation zod (validators/reviewSchemas.js).
const REVIEW_LIMITS = Object.freeze({
  RATING_MIN: 1,
  RATING_MAX: 5,
  COMMENT_MIN: 10,
  COMMENT_MAX: 1000,
});

// Avis d'un client sur un produit qu'il a acheté (commande payée).
// Un seul avis par client et par produit : le client le modifie ou le supprime.
const reviewSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "products", required: true },
    // Auteur : toujours le client de la session, jamais un nom envoyé par le navigateur.
    customerId: { type: Schema.Types.ObjectId, ref: "customers", required: true },
    authorName: { type: String, required: true, trim: true },
    rating: {
      type: Number,
      required: true,
      min: REVIEW_LIMITS.RATING_MIN,
      max: REVIEW_LIMITS.RATING_MAX,
      validate: { validator: Number.isInteger, message: "La note doit être un entier" },
    },
    comment: { type: String, required: true, trim: true, maxlength: REVIEW_LIMITS.COMMENT_MAX },
  },
  { timestamps: true }
);

reviewSchema.index({ productId: 1, customerId: 1 }, { unique: true });
// Avis d'un produit, du plus récent au plus ancien (fiche produit).
reviewSchema.index({ productId: 1, createdAt: -1, _id: -1 });
// Modération par l'admin : derniers avis, éventuellement filtrés par note.
reviewSchema.index({ rating: 1, createdAt: -1, _id: -1 });
reviewSchema.index({ createdAt: -1, _id: -1 });

const Reviews = model("reviews", reviewSchema);
module.exports = Reviews;
module.exports.REVIEW_LIMITS = REVIEW_LIMITS;
