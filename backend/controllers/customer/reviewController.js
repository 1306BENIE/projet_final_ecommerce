const reviewModel = require("../../models/reviewModel");
const responseReturn = require("../../utiles/response");
const { findVisibleProduct } = require("../../services/storefront");
const { hasPurchased, refreshProductRating, toPublicReview } = require("../../services/reviews");

const NOT_FOUND = "Produit introuvable";
const NOT_PURCHASED = "Seuls les clients qui ont acheté ce produit peuvent le noter";

// Toutes les routes : client connecté (customerAuth). L'auteur est TOUJOURS
// req.customer : un client ne peut écrire, modifier ou supprimer que son avis.
class reviewController {
  // GET /api/customer/reviews/:productId — son avis et s'il peut en donner un.
  review_get = async (req, res) => {
    const { productId } = req.params;
    const customerId = req.customer._id;
    const [review, purchased] = await Promise.all([
      reviewModel.findOne({ productId, customerId }).lean(),
      hasPurchased(customerId, productId),
    ]);
    return responseReturn(res, 200, {
      review: review ? toPublicReview(review) : null,
      canReview: Boolean(purchased),
    });
  };

  // PUT /api/customer/reviews/:productId { rating, comment } — crée ou modifie son avis.
  review_put = async (req, res) => {
    const { productId } = req.params;
    const { rating, comment } = req.body;
    const customer = req.customer;

    const [product, purchased] = await Promise.all([
      findVisibleProduct(productId),
      hasPurchased(customer._id, productId),
    ]);
    if (!product) return responseReturn(res, 404, { error: NOT_FOUND });
    if (!purchased) return responseReturn(res, 403, { error: NOT_PURCHASED });

    // Upsert sur l'index unique (produit, client) : jamais deux avis du même client.
    const result = await reviewModel.findOneAndUpdate(
      { productId, customerId: customer._id },
      { $set: { rating, comment, authorName: customer.name } },
      { upsert: true, new: true, runValidators: true, includeResultMetadata: true }
    );
    const created = !result.lastErrorObject?.updatedExisting;
    const summary = await refreshProductRating(productId);
    return responseReturn(res, created ? 201 : 200, {
      message: created ? "Merci pour votre avis !" : "Avis modifié",
      review: toPublicReview(result.value),
      summary,
    });
  };

  // DELETE /api/customer/reviews/:productId — sans erreur si l'avis n'existe déjà plus.
  review_delete = async (req, res) => {
    const { productId } = req.params;
    const { deletedCount } = await reviewModel.deleteOne({ productId, customerId: req.customer._id });
    const summary = deletedCount ? await refreshProductRating(productId) : undefined;
    return responseReturn(res, 200, { message: "Avis supprimé", ...(summary && { summary }) });
  };
}

module.exports = new reviewController();
