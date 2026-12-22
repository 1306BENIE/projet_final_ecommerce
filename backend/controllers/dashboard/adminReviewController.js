const reviewModel = require("../../models/reviewModel");
const responseReturn = require("../../utiles/response");
const { refreshProductRating } = require("../../services/reviews");

// Modération des avis par l'administrateur.
// Routes : authMiddleware + requireRole("admin").
class adminReviewController {
  // GET /api/admin/reviews?rating=1&page=1&parPage=10 — derniers avis.
  reviews_get = async (req, res) => {
    const { rating, page, parPage } = req.validQuery;
    const filter = rating ? { rating } : {};
    const [reviews, totalReview] = await Promise.all([
      reviewModel
        .find(filter)
        .populate("productId", "name slug")
        .populate("customerId", "email")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage)
        .lean(),
      reviewModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, {
      reviews: reviews.map((r) => ({
        _id: r._id,
        rating: r.rating,
        comment: r.comment,
        authorName: r.authorName,
        authorEmail: r.customerId?.email ?? null,
        product: r.productId ? { _id: r.productId._id, name: r.productId.name, slug: r.productId.slug } : null,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
      totalReview,
    });
  };

  // DELETE /api/admin/reviews/:id — retire un avis abusif ; la note du produit est recalculée.
  review_delete = async (req, res) => {
    const review = await reviewModel.findByIdAndDelete(req.params.id).lean();
    if (!review) return responseReturn(res, 404, { error: "Avis introuvable" });
    await refreshProductRating(review.productId);
    return responseReturn(res, 200, { message: "Avis supprimé", reviewId: review._id });
  };
}

module.exports = new adminReviewController();
