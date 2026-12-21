const cartItemModel = require("../../models/cartItemModel");
const { CART_LIMITS } = require("../../models/cartItemModel");
const responseReturn = require("../../utiles/response");
const { findVisibleProduct } = require("../../services/storefront");
const { loadCart } = require("../../services/cart");

const NOT_FOUND = "Produit introuvable";
const OUT_OF_STOCK = "Ce produit est en rupture de stock";

const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

// Toutes les routes : client connecté (customerAuth). Le panier est TOUJOURS
// celui de req.customer : aucun identifiant de client n'est lu dans la requête.
// Chaque modification renvoie le panier complet recalculé par le serveur.
class cartController {
  // GET /api/customer/cart
  cart_get = async (req, res) => responseReturn(res, 200, { cart: await loadCart(req.customer._id) });

  // POST /api/customer/cart — { productId, quantity } : ajoute (ou augmente la quantité).
  cart_add = async (req, res) => {
    const { productId, quantity } = req.body;
    const customerId = req.customer._id;

    // Lectures indépendantes lancées ensemble (une base distante coûte ~150 ms par aller-retour).
    const [product, line, lineCount] = await Promise.all([
      findVisibleProduct(productId),
      cartItemModel.findOne({ customerId, productId }).select("quantity").lean(),
      cartItemModel.countDocuments({ customerId }),
    ]);
    if (!product) return responseReturn(res, 404, { error: NOT_FOUND });
    if (product.stock < 1) return responseReturn(res, 409, { error: OUT_OF_STOCK });
    if (!line && lineCount >= CART_LIMITS.LINES_MAX) {
      return responseReturn(res, 409, {
        error: `Votre panier est plein (${CART_LIMITS.LINES_MAX} articles différents au maximum)`,
      });
    }

    const max = Math.min(product.stock, CART_LIMITS.QUANTITY_MAX);
    const already = line?.quantity ?? 0;
    if (already + quantity > max) {
      return responseReturn(res, 409, {
        error: already
          ? `Vous avez déjà ${plural(already, "exemplaire")} dans votre panier (${max} au maximum pour ce produit)`
          : `Quantité maximale pour ce produit : ${max}`,
      });
    }

    await cartItemModel.updateOne(
      { customerId, productId },
      { $set: { quantity: already + quantity } },
      { upsert: true, runValidators: true }
    );
    return responseReturn(res, 200, { message: "Produit ajouté au panier", cart: await loadCart(customerId) });
  };

  // PUT /api/customer/cart/:productId — { quantity } : nouvelle quantité de la ligne.
  cart_update = async (req, res) => {
    const { productId } = req.params;
    const { quantity } = req.body;
    const customerId = req.customer._id;

    const [inCart, product] = await Promise.all([
      cartItemModel.exists({ customerId, productId }),
      findVisibleProduct(productId),
    ]);
    if (!inCart) return responseReturn(res, 404, { error: "Ce produit n'est plus dans votre panier" });
    if (!product) return responseReturn(res, 409, { error: "Ce produit n'est plus disponible" });
    if (product.stock < 1) return responseReturn(res, 409, { error: OUT_OF_STOCK });
    const max = Math.min(product.stock, CART_LIMITS.QUANTITY_MAX);
    if (quantity > max) {
      return responseReturn(res, 409, { error: `Quantité maximale pour ce produit : ${max}` });
    }

    await cartItemModel.updateOne({ customerId, productId }, { $set: { quantity } }, { runValidators: true });
    return responseReturn(res, 200, { cart: await loadCart(customerId) });
  };

  // DELETE /api/customer/cart/:productId — sans erreur si la ligne n'existe déjà plus.
  cart_remove = async (req, res) => {
    const customerId = req.customer._id;
    await cartItemModel.deleteOne({ customerId, productId: req.params.productId });
    return responseReturn(res, 200, { message: "Produit retiré du panier", cart: await loadCart(customerId) });
  };
}

module.exports = new cartController();
