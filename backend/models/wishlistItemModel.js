const { Schema, model } = require("mongoose");

const WISHLIST_LIMITS = Object.freeze({ ITEMS_MAX: 100 });

// Produit mis de côté par un client. Comme pour le panier, seule la référence
// est stockée : nom, prix et image sont relus sur le produit.
const wishlistItemSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "customers", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "products", required: true },
  },
  { timestamps: true }
);

wishlistItemSchema.index({ customerId: 1, productId: 1 }, { unique: true });
// Affichage : du plus récent au plus ancien.
wishlistItemSchema.index({ customerId: 1, createdAt: -1 });

const WishlistItems = model("wishlistItems", wishlistItemSchema);
module.exports = WishlistItems;
module.exports.WISHLIST_LIMITS = WISHLIST_LIMITS;
