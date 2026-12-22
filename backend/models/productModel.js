const { Schema, model } = require("mongoose");
const { discountedPrice } = require("../utiles/pricing");

// Limites partagées avec la validation zod (validators/productSchemas.js).
const PRODUCT_LIMITS = Object.freeze({
  MAX_IMAGES: 6,
  NAME_MAX: 120,
  BRAND_MAX: 60,
  DESCRIPTION_MAX: 5000,
  // Prix en unités mineures (centimes) : 1 à 100 000 000, soit 1 000 000,00.
  PRICE_MIN: 1,
  PRICE_MAX: 100_000_000,
  DISCOUNT_MAX: 90, // en %
  STOCK_MAX: 1_000_000,
});

const isInteger = { validator: Number.isInteger, message: "{PATH} doit être un entier" };

const imageSchema = new Schema(
  {
    url: { type: String, required: true },
    // Identifiant Cloudinary : nécessaire pour supprimer l'image.
    publicId: { type: String, required: true },
  }
  // _id conservé : il identifie l'image dans les routes de remplacement / suppression.
);

const productSchema = new Schema(
  {
    // Propriétaire : toujours req.id côté serveur, jamais une valeur envoyée par le client.
    sellerId: { type: Schema.Types.ObjectId, ref: "sellers", required: true },
    // Référence (et non le nom) : renommer une catégorie ne casse pas ses produits.
    categoryId: { type: Schema.Types.ObjectId, ref: "categorys", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: PRODUCT_LIMITS.NAME_MAX },
    // Unique : sert d'adresse publique du produit dans la boutique.
    slug: { type: String, required: true, unique: true },
    brand: { type: String, required: true, trim: true, maxlength: PRODUCT_LIMITS.BRAND_MAX },
    // Montant en unités mineures (centimes) : jamais de nombre à virgule pour de l'argent.
    price: {
      type: Number,
      required: true,
      min: PRODUCT_LIMITS.PRICE_MIN,
      max: PRODUCT_LIMITS.PRICE_MAX,
      validate: isInteger,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
      max: PRODUCT_LIMITS.DISCOUNT_MAX,
      validate: isInteger,
    },
    // Le stock ne descend jamais sous 0 (les commandes le décrémenteront avec un $inc conditionnel).
    stock: { type: Number, required: true, min: 0, max: PRODUCT_LIMITS.STOCK_MAX, validate: isInteger },
    description: { type: String, required: true, trim: true, maxlength: PRODUCT_LIMITS.DESCRIPTION_MAX },
    images: {
      type: [imageSchema],
      validate: {
        validator: (images) => images.length >= 1 && images.length <= PRODUCT_LIMITS.MAX_IMAGES,
        message: `Entre 1 et ${PRODUCT_LIMITS.MAX_IMAGES} images`,
      },
    },
    // Prix payé par le client (après remise), calculé par le serveur à chaque
    // enregistrement : jamais envoyé par le client. Sert aux filtres et tris de prix.
    finalPrice: { type: Number, min: 0, validate: isInteger },
    // Moyenne des avis (arrondie au dixième) et nombre d'avis : recalculés par le
    // serveur à chaque avis ajouté, modifié ou supprimé (services/reviews.js).
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0, validate: isInteger },
  },
  { timestamps: true }
);

// create() et save() passent ici : finalPrice suit toujours price et discount.
// (Les mises à jour d'images par findOneAndUpdate ne touchent pas au prix.)
productSchema.pre("validate", function computeFinalPrice() {
  if (Number.isInteger(this.price)) this.finalPrice = discountedPrice(this.price, this.discount ?? 0);
});

// Liste « mes produits » du vendeur, du plus récent au plus ancien.
productSchema.index({ sellerId: 1, createdAt: -1, _id: -1 });
// Vitrine : tris « nouveautés », « prix » et « mieux notés ».
productSchema.index({ createdAt: -1, _id: -1 });
productSchema.index({ finalPrice: 1, _id: 1 });
productSchema.index({ rating: -1, _id: -1 });

const Products = model("products", productSchema);
module.exports = Products;
module.exports.PRODUCT_LIMITS = PRODUCT_LIMITS;
