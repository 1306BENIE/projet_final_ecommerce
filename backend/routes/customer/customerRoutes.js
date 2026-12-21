const express = require("express");
const customerAuthController = require("../../controllers/customer/customerAuthController");
const cartController = require("../../controllers/customer/cartController");
const wishlistController = require("../../controllers/customer/wishlistController");
const customerAuth = require("../../middleware/customerAuth");
const validate = require("../../middleware/validate");
const validateObjectId = require("../../middleware/validateObjectId");
const {
  customerRegisterSchema,
  customerLoginSchema,
  customerPasswordSchema,
  addToCartSchema,
  updateCartSchema,
} = require("../../validators/customerSchemas");

const router = express.Router();
const productId = validateObjectId("productId");

// Compte client (boutique). Cookie de session : customerToken.
router.post("/customer/register", validate(customerRegisterSchema), customerAuthController.register);
router.post("/customer/login", validate(customerLoginSchema), customerAuthController.login);
router.post("/customer/logout", customerAuthController.logout);
router.get("/customer/me", customerAuth, customerAuthController.me);
router.put("/customer/password", customerAuth, validate(customerPasswordSchema), customerAuthController.change_password);

// Panier
router.get("/customer/cart", customerAuth, cartController.cart_get);
router.post("/customer/cart", customerAuth, validate(addToCartSchema), cartController.cart_add);
router.put("/customer/cart/:productId", customerAuth, productId, validate(updateCartSchema), cartController.cart_update);
router.delete("/customer/cart/:productId", customerAuth, productId, cartController.cart_remove);

// Liste de souhaits
router.get("/customer/wishlist", customerAuth, wishlistController.wishlist_get);
router.put("/customer/wishlist/:productId", customerAuth, productId, wishlistController.wishlist_add);
router.delete("/customer/wishlist/:productId", customerAuth, productId, wishlistController.wishlist_remove);

module.exports = router;
