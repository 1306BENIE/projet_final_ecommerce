const sellerModel = require("../models/sellerModel");

// À placer après authMiddleware et requireRole("seller").
// Le statut est relu en base à chaque requête : un vendeur désactivé par
// l'admin perd l'accès immédiatement, sans attendre l'expiration de son jeton.
const requireActiveSeller = async (req, res, next) => {
  const seller = await sellerModel.findById(req.id).select("status").lean();
  if (!seller) {
    return res.status(401).json({ error: "Session expirée, veuillez vous reconnecter" });
  }
  if (seller.status !== "active") {
    return res.status(403).json({
      error: "Votre compte vendeur doit être validé par l'administrateur pour gérer des produits",
    });
  }
  next();
};

module.exports = requireActiveSeller;
