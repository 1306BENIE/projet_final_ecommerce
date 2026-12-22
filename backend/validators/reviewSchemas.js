const { z } = require("zod");
const { REVIEW_LIMITS: L } = require("../models/reviewModel");
const { intParam } = require("./homeSchemas");

// PUT /api/customer/reviews/:productId — l'auteur vient de la session.
const reviewSchema = z.object({
  rating: z
    .number({ error: "Choisissez une note" })
    .int({ error: "La note doit être un nombre entier d'étoiles" })
    .min(L.RATING_MIN, { error: `La note minimale est ${L.RATING_MIN}` })
    .max(L.RATING_MAX, { error: `La note maximale est ${L.RATING_MAX}` }),
  comment: z
    .string({ error: "Le commentaire est obligatoire" })
    .trim()
    .min(L.COMMENT_MIN, { error: `Le commentaire doit contenir au moins ${L.COMMENT_MIN} caractères` })
    .max(L.COMMENT_MAX, { error: `Le commentaire : ${L.COMMENT_MAX} caractères maximum` }),
});

// GET /api/home/products/:productId/reviews
const reviewListQuerySchema = z.object({
  page: intParam("Page", 1, 1000).default(1),
  parPage: intParam("Avis par page", 1, 20).default(5),
});

// GET /api/admin/reviews?rating=1
const adminReviewQuerySchema = z.object({
  rating: intParam("Note", L.RATING_MIN, L.RATING_MAX).optional(),
  page: intParam("Page", 1, 1000).default(1),
  parPage: intParam("Avis par page", 1, 50).default(10),
});

module.exports = { reviewSchema, reviewListQuerySchema, adminReviewQuerySchema };
