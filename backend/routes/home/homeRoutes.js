const express = require("express");
const validateQuery = require("../../middleware/validateQuery");
const { productQuerySchema } = require("../../validators/homeSchemas");
const publicCache = require("../../middleware/publicCache");
const homeController = require("../../controllers/home/homeController");
const seoController = require("../../controllers/home/seoController");
const bannerController = require("../../controllers/home/bannerController");
const reviewController = require("../../controllers/home/reviewController");
const validateObjectId = require("../../middleware/validateObjectId");
const { reviewListQuerySchema } = require("../../validators/reviewSchemas");
const router = express.Router();

// Vitrine publique : aucune session requise, lecture seule. Seuls les produits
// des vendeurs actifs avec une boutique sont visibles (services/storefront.js).
router.get("/home/categories", publicCache(300), homeController.categories);
router.get("/home/sections", publicCache(60), homeController.sections);
router.get("/home/banners", publicCache(60), bannerController.banners);
router.get("/home/products", validateQuery(productQuerySchema), homeController.products);
router.get("/home/product/:slug", homeController.product);
router.get(
  "/home/products/:productId/reviews",
  validateObjectId("productId"),
  validateQuery(reviewListQuerySchema),
  reviewController.reviews_get
);

// Plan du site pour les moteurs de recherche (adresses de la boutique).
router.get("/sitemap.xml", seoController.sitemap);

module.exports = router;
