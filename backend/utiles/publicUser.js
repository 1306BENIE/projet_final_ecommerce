const adminModel = require("../models/adminModel");
const sellerModel = require("../models/sellerModel");

// Modèle correspondant au rôle porté par le jeton (null pour un rôle inconnu).
const modelForRole = (role) => ({ admin: adminModel, seller: sellerModel })[role] || null;

// Données renvoyées au front sur l'utilisateur connecté (jamais le mot de passe).
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  image: user.image,
  ...(user.role === "seller" && {
    status: user.status,
    // Motif d'une désactivation, affiché au vendeur sur sa page « compte désactivé ».
    statusReason: user.status === "deactive" ? user.statusReason || "" : "",
    payment: user.payment,
    shopInfo: user.shopInfo || {},
  }),
});

module.exports = { publicUser, modelForRole };
