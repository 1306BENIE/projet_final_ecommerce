// À placer après authMiddleware : router.post("/x", authMiddleware, requireRole("admin"), ...)
const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.role)) {
      return res.status(403).json({ error: "Accès refusé" });
    }
    next();
  };

module.exports = requireRole;
