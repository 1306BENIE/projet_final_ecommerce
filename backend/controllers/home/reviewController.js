const reviewModel = require("../../models/reviewModel");
const responseReturn = require("../../utiles/response");
const { findVisibleProduct } = require("../../services/storefront");
const { reviewSummary, toPublicReview } = require("../../services/reviews");

class reviewController {
  // GET /api/home/products/:productId/reviews?page=1&parPage=5 — public.
  // Produit inexistant ou vendeur non visible : 404, comme la fiche produit.
  reviews_get = async (req, res) => {
    const { productId } = req.params;
    const { page, parPage } = req.validQuery;
    const [product, summary, reviews] = await Promise.all([
      findVisibleProduct(productId),
      reviewSummary(productId),
      reviewModel
        .find({ productId })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage)
        .lean(),
    ]);
    if (!product) return responseReturn(res, 404, { error: "Produit introuvable" });
    return responseReturn(res, 200, { reviews: reviews.map(toPublicReview), totalReview: summary.count, summary });
  };
}

module.exports = new reviewController();
