const { Schema, model } = require("mongoose");

// Limites partagées avec la validation zod (validators/customerSchemas.js).
const CART_LIMITS = Object.freeze({
  QUANTITY_MAX: 99, // par article (et jamais plus que le stock)
  LINES_MAX: 50, // articles différents dans un panier
});

const isInteger = { validator: Number.isInteger, message: "{PATH} doit être un entier" };

// Une ligne de panier = un produit et sa quantité. Seule la référence du
// produit est stockée : le prix et le stock sont relus à chaque affichage,
// jamais copiés (une copie deviendrait fausse au premier changement de prix).
const cartItemSchema = new Schema(
  {
    // Propriétaire : toujours le client de la session, jamais une valeur du client HTTP.
    customerId: { type: Schema.Types.ObjectId, ref: "customers", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "products", required: true },
    quantity: { type: Number, required: true, min: 1, max: CART_LIMITS.QUANTITY_MAX, validate: isInteger },
  },
  { timestamps: true }
);

// Un produit n'apparaît qu'une fois par panier (ajouter à nouveau = augmenter la quantité).
cartItemSchema.index({ customerId: 1, productId: 1 }, { unique: true });

const CartItems = model("cartItems", cartItemSchema);
module.exports = CartItems;
module.exports.CART_LIMITS = CART_LIMITS;
