const express = require("express");
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const validateObjectId = require("../../middleware/validateObjectId");
const CategoryController = require("../../controllers/dashboard/CategoryController");
const router = express.Router();

const admin = [authMiddleware, requireRole("admin")];

// La liste sert aussi aux vendeurs (choix de la catégorie d'un produit) ;
// création, modification et suppression sont réservées à l'admin.
router.get("/category-get", authMiddleware, requireRole("admin", "seller"), CategoryController.get_category);
router.post("/category-add", ...admin, CategoryController.add_category);
router.put("/category-update/:id", ...admin, validateObjectId("id"), CategoryController.update_category);
router.delete("/category/:id", ...admin, validateObjectId("id"), CategoryController.delete_category);

module.exports = router;
