const router = require("express").Router();
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const requireActiveSeller = require("../../middleware/requireActiveSeller");
const validateObjectId = require("../../middleware/validateObjectId");
const validate = require("../../middleware/validate");
const { productFieldsSchema } = require("../../validators/productSchemas");
const productController = require("../../controllers/dashboard/productController");

// Ordre des contrôles : session (401) → rôle (403) → format des identifiants (400)
// → validation du corps JSON (400) → compte vendeur actif (403, lecture en base).
const seller = [authMiddleware, requireRole("seller")];
const id = validateObjectId("id");
const imageId = validateObjectId("imageId");

// Lecture : tout vendeur, limité à ses propres produits.
router.get("/products-get", ...seller, productController.products_get);
router.get("/product-get/:id", ...seller, id, productController.product_get);

// Écriture : vendeur validé par l'administrateur.
router.post("/product-add", ...seller, requireActiveSeller, productController.add_product);
router.put(
  "/product-update/:id",
  ...seller,
  id,
  validate(productFieldsSchema),
  requireActiveSeller,
  productController.product_update
);
router.delete("/product/:id", ...seller, id, requireActiveSeller, productController.product_delete);

router.post("/product/:id/images", ...seller, id, requireActiveSeller, productController.images_add);
router.put(
  "/product/:id/images/:imageId",
  ...seller,
  id,
  imageId,
  requireActiveSeller,
  productController.image_replace
);
router.delete(
  "/product/:id/images/:imageId",
  ...seller,
  id,
  imageId,
  requireActiveSeller,
  productController.image_delete
);

module.exports = router;
