const sellerModel = require("../models/sellerModel");
const productModel = require("../models/productModel");

// Règle de visibilité de la vitrine : un produit n'est montré aux clients que
// si son vendeur est ACTIF et a renseigné sa BOUTIQUE. Un vendeur suspendu
// disparaît immédiatement de la vitrine, sans toucher à ses produits.
//
// Le statut est relu à chaque requête (aucune copie à synchroniser sur les
// produits). Le nombre de vendeurs reste petit devant celui des produits :
// la liste d'identifiants tient dans un filtre $in.
const VISIBLE_SELLER = { status: "active", shopSlug: { $type: "string" } };
const visibleSellerIds = () => sellerModel.distinct("_id", VISIBLE_SELLER);

// Produit achetable depuis la vitrine (panier, liste de souhaits) : il existe
// ET son vendeur est visible. Sinon null, sans dire lequel des deux manque.
const findVisibleProduct = async (productId) => {
  const product = await productModel.findById(productId).select("sellerId stock").lean();
  if (!product) return null;
  const visible = await sellerModel.exists({ _id: product.sellerId, ...VISIBLE_SELLER });
  return visible ? product : null;
};

// Champs publics d'un produit : ni publicId Cloudinary, ni données du vendeur
// autres que sa boutique.
const PUBLIC_FIELDS = "name slug brand price discount finalPrice stock rating images._id images.url categoryId sellerId createdAt";

const REFS = [
  { path: "categoryId", select: "name slug" },
  { path: "sellerId", select: "shopInfo.shopName shopSlug" },
];
const withRefs = (query) => query.populate(REFS);

// Même chose pour un produit référencé par un autre document (ligne de panier...).
const populateProduct = { path: "productId", select: PUBLIC_FIELDS, populate: REFS };

// Forme publique stable d'un produit (document .lean() peuplé par withRefs).
const toPublicProduct = (p) => ({
  _id: p._id,
  name: p.name,
  slug: p.slug,
  brand: p.brand,
  price: p.price,
  discount: p.discount,
  finalPrice: p.finalPrice,
  stock: p.stock,
  rating: p.rating,
  images: (p.images || []).map((image) => ({ _id: image._id, url: image.url })),
  category: p.categoryId ? { _id: p.categoryId._id, name: p.categoryId.name, slug: p.categoryId.slug } : null,
  shop: p.sellerId
    ? { _id: p.sellerId._id, name: p.sellerId.shopInfo?.shopName || "", slug: p.sellerId.shopSlug || "" }
    : null,
  ...(p.description !== undefined && { description: p.description }),
});

module.exports = { visibleSellerIds, findVisibleProduct, PUBLIC_FIELDS, withRefs, populateProduct, toPublicProduct };
