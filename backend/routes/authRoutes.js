const express = require("express");
const authControllers = require("../controllers/authControllers");
const authMiddleware = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const requireRole = require("../middleware/requireRole");
const { loginSchema, sellerRegisterSchema, changePasswordSchema } = require("../validators/authSchemas");
const router = express.Router();

router.post("/admin-login", validate(loginSchema), authControllers.admin_login);
router.post("/seller-register", validate(sellerRegisterSchema), authControllers.seller_register);
router.post("/seller-login", validate(loginSchema), authControllers.seller_login);
router.get("/get-user", authMiddleware, authControllers.getUser);
router.put(
  "/change-password",
  authMiddleware,
  requireRole("admin", "seller"),
  validate(changePasswordSchema),
  authControllers.change_password
);
router.post("/logout", authControllers.logout);

module.exports = router;
