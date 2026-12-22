const wishlistItemModel = require("../../models/wishlistItemModel");
const { WISHLIST_LIMITS } = require("../../models/wishlistItemModel");
const responseReturn = require("../../utiles/response");
const { findVisibleProduct } = require("../../services/storefront");
const { loadWishlist } = require("../../services/wishlist");

// Toutes les routes : client connecté (customerAuth), liste de req.customer.
// Ajouter et retirer sont idempotents : les répéter ne change rien.
class wishlistController {
  // GET /api/customer/wishlist
  wishlist_get = async (req, res) =>
    responseReturn(res, 200, { wishlist: await loadWishlist(req.customer._id) });

  // PUT /api/customer/wishlist/:productId
  wishlist_add = async (req, res) => {
    const { productId } = req.params;
    const customerId = req.customer._id;

    // Lectures indépendantes lancées ensemble.
    const [product, exists, count] = await Promise.all([
      findVisibleProduct(productId),
      wishlistItemModel.exists({ customerId, productId }),
      wishlistItemModel.countDocuments({ customerId }),
    ]);
    if (!product) return responseReturn(res, 404, { error: "Produit introuvable" });
    if (!exists && count >= WISHLIST_LIMITS.ITEMS_MAX) {
      return responseReturn(res, 409, {
        error: `Votre liste de souhaits est pleine (${WISHLIST_LIMITS.ITEMS_MAX} produits au maximum)`,
      });
    }
    if (!exists) {
      // upsert : deux clics simultanés ne créent pas de doublon.
      await wishlistItemModel.updateOne({ customerId, productId }, { $setOnInsert: { customerId, productId } }, { upsert: true });
    }
    return responseReturn(res, 200, {
      message: "Ajouté à votre liste de souhaits",
      wishlist: await loadWishlist(customerId),
    });
  };

  // DELETE /api/customer/wishlist/:productId
  wishlist_remove = async (req, res) => {
    const customerId = req.customer._id;
    await wishlistItemModel.deleteOne({ customerId, productId: req.params.productId });
    return responseReturn(res, 200, {
      message: "Retiré de votre liste de souhaits",
      wishlist: await loadWishlist(customerId),
    });
  };
}

module.exports = new wishlistController();
