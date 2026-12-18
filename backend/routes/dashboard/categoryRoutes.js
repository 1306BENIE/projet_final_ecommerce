const express = require("express");
const authMiddleware = require("../../middleware/authMiddleware");
const CategoryController = require("../../controllers/dashboard/CategoryController");
const router = express.Router();

router.post("/category-add", authMiddleware, CategoryController.add_category);
router.get("/category-get", authMiddleware, CategoryController.get_category);

module.exports = router;
