const { Types } = require("mongoose");
const wishlistItemModel = require("../models/wishlistItemModel");
const { isVisibleSeller, lookupProduct, toPublicProduct } = require("./storefront");

// Liste de souhaits d'un client, du plus récent au plus ancien. Un produit dont
// le vendeur n'est plus visible reste listé (available: false) pour que le
// client comprenne où il est passé et puisse le retirer.
//
// Forme : { items: [{ product, available, addedAt }], productIds }
const loadWishlist = async (customerId) => {
  // Une seule requête : lignes + produits + vendeurs + catégories.
  const lines = await wishlistItemModel.aggregate([
    { $match: { customerId: new Types.ObjectId(String(customerId)) } },
    { $sort: { createdAt: -1, _id: -1 } },
    ...lookupProduct("productId"),
  ]);

  // Produit supprimé par son vendeur : retiré de la liste.
  const orphans = lines.filter((line) => !line.productId).map((line) => line._id);
  if (orphans.length) await wishlistItemModel.deleteMany({ _id: { $in: orphans } });

  const items = lines
    .filter((line) => line.productId)
    .map((line) => ({
      product: toPublicProduct(line.productId),
      available: isVisibleSeller(line.productId.sellerId),
      addedAt: line.createdAt,
    }));

  return { items, productIds: items.map((item) => item.product._id) };
};

module.exports = { loadWishlist };
