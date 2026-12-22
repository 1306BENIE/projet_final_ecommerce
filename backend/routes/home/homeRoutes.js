const express = require("express");
const validateQuery = require("../../middleware/validateQuery");
const { productQuerySchema } = require("../../validators/homeSchemas");
const homeController = require("../../controllers/home/homeController");
const reviewController = require("../../controllers/home/reviewController");
const validateObjectId = require("../../middleware/validateObjectId");
const { reviewListQuerySchema } = require("../../validators/reviewSchemas");
const router = express.Router();

// Vitrine publique : aucune session requise, lecture seule. Seuls les produits
// des vendeurs actifs avec une boutique sont visibles (services/storefront.js).
router.get("/home/categories", homeController.categories);
router.get("/home/sections", homeController.sections);
router.get("/home/products", validateQuery(productQuerySchema), homeController.products);
router.get("/home/product/:slug", homeController.product);
router.get(
  "/home/products/:productId/reviews",
  validateObjectId("productId"),
  validateQuery(reviewListQuerySchema),
  reviewController.reviews_get
);

module.exports = router;
