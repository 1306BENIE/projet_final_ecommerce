const express = require("express");
const authMiddleware = require("../../middleware/authMiddleware");
const requireRole = require("../../middleware/requireRole");
const CategoryController = require("../../controllers/dashboard/CategoryController");
const router = express.Router();

// Création réservée à l'admin ; la liste sert aussi aux vendeurs (ajout de produit).
router.post("/category-add", authMiddleware, requireRole("admin"), CategoryController.add_category);
router.get("/category-get", authMiddleware, requireRole("admin", "seller"), CategoryController.get_category);

module.exports = router;
