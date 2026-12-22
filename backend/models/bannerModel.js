const { Schema, model } = require("mongoose");

// pending : proposée par un vendeur, en attente de l'admin ;
// approved : diffusée sur l'accueil de la boutique (pendant ses dates) ;
// rejected : refusée ou retirée par l'admin (motif dans rejectionReason).
const BANNER_STATUSES = ["pending", "approved", "rejected"];

// Où mène un clic sur la bannière : uniquement des pages de la boutique
// (jamais une adresse externe libre, qui ouvrirait la porte à l'hameçonnage).
// product : fiche produit ; category : catalogue filtré ; catalog : tout le catalogue.
const BANNER_TARGETS = ["product", "category", "catalog"];

// Limites partagées avec la validation zod (validators/bannerSchemas.js).
const BANNER_LIMITS = Object.freeze({
  TITLE_MIN: 3,
  TITLE_MAX: 80,
  REASON_MIN: 5,
  REASON_MAX: 300,
  POSITION_MAX: 999,
  POSITION_DEFAULT: 100,
  // Propositions en attente ou diffusées par vendeur : évite qu'une boutique
  // occupe tout le carrousel ou noie l'admin sous les demandes.
  SELLER_OPEN_MAX: 3,
  // Bannières montrées à la fois sur l'accueil.
  PUBLIC_MAX: 6,
  // Diffusion programmée : un an maximum.
  SCHEDULE_DAYS_MAX: 366,
});

const isInteger = { validator: Number.isInteger, message: "{PATH} doit être un entier" };

const imageSchema = new Schema(
  {
    url: { type: String, required: true },
    // Identifiant Cloudinary : nécessaire pour supprimer l'image.
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const targetSchema = new Schema(
  {
    kind: { type: String, enum: BANNER_TARGETS, required: true },
    // Références (et non slugs) : renommer un produit ne casse pas le lien.
    productId: { type: Schema.Types.ObjectId, ref: "products" },
    categoryId: { type: Schema.Types.ObjectId, ref: "categorys" },
  },
  { _id: false }
);

const bannerSchema = new Schema(
  {
    // seller : proposée par un vendeur (sellerId) ; admin : créée par l'admin
    // (createdBy), diffusée sans validation.
    author: { type: String, enum: ["seller", "admin"], required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "sellers" },
    createdBy: { type: Schema.Types.ObjectId, ref: "admins" },
    // Texte de la bannière : sert aussi de texte alternatif à l'image.
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: BANNER_LIMITS.TITLE_MIN,
      maxlength: BANNER_LIMITS.TITLE_MAX,
    },
    image: { type: imageSchema, required: true },
    target: { type: targetSchema, required: true },
    status: { type: String, enum: BANNER_STATUSES, default: "pending" },
    // Augmente à chaque modification du contenu (image, titre, cible) :
    // l'admin approuve une révision précise, jamais une version qu'il n'a pas vue.
    revision: { type: Number, default: 1, min: 1, validate: isInteger },
    // Ordre dans le carrousel (croissant), réglé par l'admin.
    position: {
      type: Number,
      default: BANNER_LIMITS.POSITION_DEFAULT,
      min: 0,
      max: BANNER_LIMITS.POSITION_MAX,
      validate: isInteger,
    },
    // Fenêtre de diffusion [startsAt, endsAt[ ; null = sans limite.
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, maxlength: BANNER_LIMITS.REASON_MAX },
    reviewedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "admins" },
  },
  { timestamps: true }
);

// Accueil : bannières approuvées, dans l'ordre du carrousel.
bannerSchema.index({ status: 1, position: 1 });
// « Mes bannières » du vendeur, et comptage de ses propositions ouvertes.
bannerSchema.index({ sellerId: 1, status: 1, createdAt: -1 });
// Suppression des bannières d'un produit supprimé.
bannerSchema.index({ "target.productId": 1 });

module.exports = model("banners", bannerSchema);
module.exports.BANNER_STATUSES = BANNER_STATUSES;
module.exports.BANNER_TARGETS = BANNER_TARGETS;
module.exports.BANNER_LIMITS = BANNER_LIMITS;
