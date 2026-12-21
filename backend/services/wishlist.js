const wishlistItemModel = require("../models/wishlistItemModel");
const { visibleSellerIds, populateProduct, toPublicProduct } = require("./storefront");

// Liste de souhaits d'un client, du plus récent au plus ancien. Un produit dont
// le vendeur n'est plus visible reste listé (available: false) pour que le
// client comprenne où il est passé et puisse le retirer.
//
// Forme : { items: [{ product, available, addedAt }], productIds }
const loadWishlist = async (customerId) => {
  const [sellerIds, lines] = await Promise.all([
    visibleSellerIds(),
    wishlistItemModel.find({ customerId }).sort({ createdAt: -1, _id: -1 }).populate(populateProduct).lean(),
  ]);

  // Produit supprimé par son vendeur : retiré de la liste.
  const orphans = lines.filter((line) => !line.productId).map((line) => line._id);
  if (orphans.length) await wishlistItemModel.deleteMany({ _id: { $in: orphans } });

  const visible = new Set(sellerIds.map(String));
  const items = lines
    .filter((line) => line.productId)
    .map((line) => {
      const product = toPublicProduct(line.productId);
      return {
        product,
        available: Boolean(product.shop && visible.has(String(product.shop._id))),
        addedAt: line.createdAt,
      };
    });

  return { items, productIds: items.map((item) => item.product._id) };
};

module.exports = { loadWishlist };
