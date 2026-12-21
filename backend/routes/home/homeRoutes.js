const express = require("express");
const validateQuery = require("../../middleware/validateQuery");
const { productQuerySchema } = require("../../validators/homeSchemas");
const homeController = require("../../controllers/home/homeController");
const router = express.Router();

// Vitrine publique : aucune session requise, lecture seule. Seuls les produits
// des vendeurs actifs avec une boutique sont visibles (services/storefront.js).
router.get("/home/categories", homeController.categories);
router.get("/home/sections", homeController.sections);
router.get("/home/products", validateQuery(productQuerySchema), homeController.products);
router.get("/home/product/:slug", homeController.product);

module.exports = router;
