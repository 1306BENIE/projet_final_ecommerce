const express = require("express");
const authControllers = require("../controllers/authControllers");
const authMiddleware = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { loginSchema, sellerRegisterSchema } = require("../validators/authSchemas");
const router = express.Router();

router.post("/admin-login", validate(loginSchema), authControllers.admin_login);
router.post("/seller-register", validate(sellerRegisterSchema), authControllers.seller_register);
router.post("/seller-login", validate(loginSchema), authControllers.seller_login);
router.get("/get-user", authMiddleware, authControllers.getUser);
router.post("/logout", authControllers.logout);

module.exports = router;
