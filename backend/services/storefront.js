const { Types } = require("mongoose");
const sellerModel = require("../models/sellerModel");
const productModel = require("../models/productModel");
const categoryModel = require("../models/categoryModel");

// Règle de visibilité de la vitrine : un produit n'est montré aux clients que
// si son vendeur est ACTIF et a renseigné sa BOUTIQUE. Un vendeur suspendu
// disparaît immédiatement de la vitrine, sans toucher à ses produits.
//
// Le statut est relu à chaque requête (aucune copie à synchroniser sur les
// produits). Le nombre de vendeurs reste petit devant celui des produits :
// la liste d'identifiants tient dans un filtre $in.
const VISIBLE_SELLER = { status: "active", shopSlug: { $type: "string" } };
const visibleSellerIds = () => sellerModel.distinct("_id", VISIBLE_SELLER);

// Même règle, appliquée à un vendeur déjà lu (voir PRODUCT_STAGES).
const isVisibleSeller = (seller) => seller?.status === "active" && typeof seller.shopSlug === "string";

// Champs publics d'un produit : ni publicId Cloudinary, ni données du vendeur
// autres que sa boutique.
const PUBLIC_FIELDS =
  "name slug brand price discount finalPrice stock rating reviewCount images._id images.url categoryId sellerId createdAt";

const REFS = [
  { path: "categoryId", select: "name slug" },
  { path: "sellerId", select: "shopInfo.shopName shopSlug" },
];
const withRefs = (query) => query.populate(REFS);

// Version agrégation de withRefs, pour le panier et la liste de souhaits :
// champs publics, catégorie et vendeur (statut compris, pour la visibilité)
// en UNE requête à MongoDB, au lieu d'une par collection. Avec une base
// distante (Atlas), chaque aller-retour coûte environ 150 ms.
const refLookup = (from, localField, project) => ({
  $lookup: { from, localField, foreignField: "_id", as: localField, pipeline: [{ $project: project }] },
});
const PRODUCT_STAGES = [
  { $project: Object.fromEntries(PUBLIC_FIELDS.split(" ").map((field) => [field, 1])) },
  refLookup(categoryModel.collection.name, "categoryId", { name: 1, slug: 1 }),
  refLookup(sellerModel.collection.name, "sellerId", { "shopInfo.shopName": 1, shopSlug: 1, status: 1 }),
  { $set: { categoryId: { $first: "$categoryId" }, sellerId: { $first: "$sellerId" } } },
];

// Remplace `field` (identifiant de produit) d'un autre document par le produit
// public. Produit supprimé : `field` est absent du résultat.
const lookupProduct = (field) => [
  {
    $lookup: {
      from: productModel.collection.name,
      localField: field,
      foreignField: "_id",
      as: field,
      pipeline: PRODUCT_STAGES,
    },
  },
  { $set: { [field]: { $first: `$${field}` } } },
];

// Produit achetable depuis la vitrine (panier, liste de souhaits) : il existe
// ET son vendeur est visible. Sinon null, sans dire lequel des deux manque.
// productId : identifiant déjà validé (24 caractères hexadécimaux).
const findVisibleProduct = async (productId) => {
  const [product] = await productModel.aggregate([
    { $match: { _id: new Types.ObjectId(String(productId)) } },
    ...PRODUCT_STAGES,
  ]);
  return product && isVisibleSeller(product.sellerId) ? product : null;
};

// Forme publique stable d'un produit (document peuplé par withRefs ou PRODUCT_STAGES).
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
  reviewCount: p.reviewCount ?? 0,
  images: (p.images || []).map((image) => ({ _id: image._id, url: image.url })),
  category: p.categoryId ? { _id: p.categoryId._id, name: p.categoryId.name, slug: p.categoryId.slug } : null,
  shop: p.sellerId
    ? { _id: p.sellerId._id, name: p.sellerId.shopInfo?.shopName || "", slug: p.sellerId.shopSlug || "" }
    : null,
  ...(p.description !== undefined && { description: p.description }),
});

module.exports = {
  VISIBLE_SELLER,
  visibleSellerIds,
  isVisibleSeller,
  findVisibleProduct,
  PUBLIC_FIELDS,
  withRefs,
  lookupProduct,
  toPublicProduct,
};
