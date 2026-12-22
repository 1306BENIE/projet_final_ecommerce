const { Schema, model } = require("mongoose");

const SELLER_STATUSES = ["pending", "active", "deactive"];

// Limites partagées avec la validation zod (validators/sellerSchemas.js).
const SELLER_LIMITS = Object.freeze({
  SHOP_NAME_MIN: 2,
  SHOP_NAME_MAX: 60,
  PLACE_MAX: 60,
  REASON_MIN: 5,
  REASON_MAX: 300,
});

// Informations de la boutique, renseignées par le vendeur dans son profil.
const shopInfoSchema = new Schema(
  {
    shopName: { type: String, trim: true, maxlength: SELLER_LIMITS.SHOP_NAME_MAX },
    region: { type: String, trim: true, maxlength: SELLER_LIMITS.PLACE_MAX },
    city: { type: String, trim: true, maxlength: SELLER_LIMITS.PLACE_MAX },
    commune: { type: String, trim: true, maxlength: SELLER_LIMITS.PLACE_MAX },
  },
  { _id: false }
);

const sellerSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["seller"],
      default: "seller",
    },
    // pending : inscrit, en attente de l'admin ; active : peut vendre ;
    // deactive : refusé ou suspendu par l'admin (motif dans statusReason).
    status: {
      type: String,
      enum: SELLER_STATUSES,
      default: "pending",
    },
    // Traçabilité du dernier changement de statut.
    statusReason: { type: String, trim: true, maxlength: SELLER_LIMITS.REASON_MAX },
    statusUpdatedAt: { type: Date },
    statusUpdatedBy: { type: Schema.Types.ObjectId, ref: "admins" },
    // Compte de versement Stripe Connect (Express) : active quand Stripe accepte
    // d'y virer de l'argent (payouts_enabled et capacité transfers active).
    // Relu chez Stripe au retour du formulaire, jamais déclaré par le navigateur.
    payment: {
      type: String,
      enum: ["inactive", "active"],
      default: "inactive",
    },
    // Identifiant du compte Stripe Connect (acct_...). Jamais renvoyé au front :
    // lu seulement par services/payouts.js (select("+stripeAccountId")).
    stripeAccountId: { type: String, select: false },
    method: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      default: "",
    },
    // Identifiant Cloudinary de la photo de profil (pour la supprimer au remplacement).
    imagePublicId: { type: String },
    shopInfo: {
      type: shopInfoSchema,
      default: {},
    },
    // Nom de boutique normalisé ("Chez Ami" et "chez-àmi" → "chez-ami") :
    // deux boutiques ne peuvent pas porter le même nom.
    shopSlug: { type: String },
  },
  { timestamps: true }
);

// Unique seulement quand il existe (les vendeurs sans boutique n'en ont pas).
sellerSchema.index(
  { shopSlug: 1 },
  { unique: true, partialFilterExpression: { shopSlug: { $type: "string" } } }
);
// Listes de l'admin : par statut, des plus récents aux plus anciens.
sellerSchema.index({ status: 1, createdAt: -1, _id: -1 });

const Sellers = model("sellers", sellerSchema);
module.exports = Sellers;
module.exports.SELLER_STATUSES = SELLER_STATUSES;
module.exports.SELLER_LIMITS = SELLER_LIMITS;
