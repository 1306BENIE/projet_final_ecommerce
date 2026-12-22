const cartItemModel = require("../models/cartItemModel");
const { CART_LIMITS } = require("../models/cartItemModel");
const { Types } = require("mongoose");
const { isVisibleSeller, lookupProduct, toPublicProduct } = require("./storefront");

// Problèmes possibles d'une ligne, recalculés à chaque lecture du panier :
// - unavailable : le vendeur n'est plus visible (suspendu...) ;
// - out_of_stock : plus aucun exemplaire ;
// - insufficient_stock : moins d'exemplaires que la quantité demandée.
const ISSUES = Object.freeze({
  UNAVAILABLE: "unavailable",
  OUT_OF_STOCK: "out_of_stock",
  INSUFFICIENT_STOCK: "insufficient_stock",
});

const issueOf = (product, quantity, visible) => {
  if (!visible) return ISSUES.UNAVAILABLE;
  if (product.stock < 1) return ISSUES.OUT_OF_STOCK;
  if (product.stock < quantity) return ISSUES.INSUFFICIENT_STOCK;
  return null;
};

// Panier d'un client tel qu'il est AUJOURD'HUI : prix, stock et visibilité
// relus sur les produits. Tous les montants sont calculés ici (centimes),
// jamais par le navigateur.
//
// Forme : { shops: [{ shop, items, subtotal }], unavailable: [items], count,
//           itemCount, subtotal, canCheckout }
const loadCart = async (customerId) => {
  // Une seule requête : lignes + produits + vendeurs + catégories.
  const lines = await cartItemModel.aggregate([
    { $match: { customerId: new Types.ObjectId(String(customerId)) } },
    { $sort: { createdAt: 1, _id: 1 } },
    ...lookupProduct("productId"),
  ]);

  // Produit supprimé par son vendeur : la ligne n'a plus de sens, on la retire.
  const orphans = lines.filter((line) => !line.productId).map((line) => line._id);
  if (orphans.length) await cartItemModel.deleteMany({ _id: { $in: orphans } });

  const shops = new Map();
  const unavailable = [];
  let count = 0;
  let itemCount = 0;
  let subtotal = 0;
  let blocked = false;

  for (const line of lines) {
    if (!line.productId) continue;
    const product = toPublicProduct(line.productId);
    const issue = issueOf(product, line.quantity, isVisibleSeller(line.productId.sellerId));
    const item = {
      product,
      quantity: line.quantity,
      lineTotal: product.finalPrice * line.quantity,
      maxQuantity: Math.min(product.stock, CART_LIMITS.QUANTITY_MAX),
      issue,
    };
    count += line.quantity;

    if (issue === ISSUES.UNAVAILABLE || issue === ISSUES.OUT_OF_STOCK) {
      unavailable.push(item);
      continue;
    }
    const key = String(product.shop._id);
    if (!shops.has(key)) shops.set(key, { shop: product.shop, items: [], subtotal: 0 });
    const group = shops.get(key);
    group.items.push(item);
    if (issue === ISSUES.INSUFFICIENT_STOCK) {
      // Reste dans sa boutique pour que le client baisse la quantité, mais
      // n'entre pas dans le total et bloque la commande tant qu'il n'est pas réglé.
      blocked = true;
      continue;
    }
    group.subtotal += item.lineTotal;
    itemCount += line.quantity;
    subtotal += item.lineTotal;
  }

  return {
    shops: [...shops.values()],
    unavailable,
    count,
    itemCount,
    subtotal,
    canCheckout: itemCount > 0 && !blocked,
  };
};

module.exports = { loadCart, ISSUES };
