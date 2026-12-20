const bcrypt = require("bcrypt");
const adminModel = require("../models/adminModel");
const sellerModel = require("../models/sellerModel");
const sellerCustomerModel = require("../models/chat/sellerCustomerModel");
const responseReturn = require("../utiles/response");
const createToken = require("../utiles/tokenCreate");
const { setAuthCookie, clearAuthCookie } = require("../utiles/authCookie");
const { publicUser, modelForRole } = require("../utiles/publicUser");

// Message unique pour email inconnu ET mauvais mot de passe : on ne révèle pas
// quels comptes existent.
const INVALID_CREDENTIALS = "Email ou mot de passe incorrect";

// Hash factice comparé quand l'email est inconnu, pour que la réponse prenne
// le même temps que pour un compte existant (évite de deviner les emails au chronomètre).
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

const login = async (Model, req, res) => {
  const { email, password } = req.body;
  const user = await Model.findOne({ email }).select("+password");
  const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !isMatch) {
    return responseReturn(res, 401, { error: INVALID_CREDENTIALS });
  }
  const token = await createToken({ id: user._id, role: user.role });
  setAuthCookie(res, token);
  return responseReturn(res, 200, {
    message: "Connexion réussie !",
    userInfo: publicUser(user),
  });
};

class authControllers {
  admin_login = (req, res) => login(adminModel, req, res);

  seller_login = (req, res) => login(sellerModel, req, res);

  seller_register = async (req, res) => {
    const { name, email, password } = req.body;
    if (await sellerModel.exists({ email })) {
      return responseReturn(res, 409, { error: "Un compte existe déjà avec cet email" });
    }
    let seller;
    try {
      seller = await sellerModel.create({
        name,
        email,
        password: await bcrypt.hash(password, 10),
        method: "manually",
      });
    } catch (error) {
      // Deux inscriptions simultanées : l'index unique sur l'email tranche.
      if (error.code === 11000) {
        return responseReturn(res, 409, { error: "Un compte existe déjà avec cet email" });
      }
      throw error;
    }
    await sellerCustomerModel.create({ myId: seller.id });
    const token = await createToken({ id: seller.id, role: seller.role });
    setAuthCookie(res, token);
    return responseReturn(res, 201, {
      message: "Inscription réussie !",
      userInfo: publicUser(seller),
    });
  };

  getUser = async (req, res) => {
    const Model = modelForRole(req.role);
    const user = Model && (await Model.findById(req.id));
    if (!user) {
      // Compte supprimé depuis l'émission du jeton : la session n'est plus valide.
      clearAuthCookie(res);
      return responseReturn(res, 401, { error: "Session invalide, veuillez vous reconnecter" });
    }
    return responseReturn(res, 200, { userInfo: publicUser(user) });
  };

  // PUT /api/change-password — admin ou vendeur connecté.
  // L'utilisateur est celui de la session (req.id), jamais un email envoyé par le client.
  change_password = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const Model = modelForRole(req.role);
    const user = Model && (await Model.findById(req.id).select("+password"));
    if (!user) {
      clearAuthCookie(res);
      return responseReturn(res, 401, { error: "Session invalide, veuillez vous reconnecter" });
    }
    if (!(await bcrypt.compare(oldPassword, user.password))) {
      // 400 et non 401 : la session reste valide, seule la saisie est fausse.
      return responseReturn(res, 400, { error: "Ancien mot de passe incorrect" });
    }
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    // Nouveau jeton pour la session en cours.
    setAuthCookie(res, await createToken({ id: user._id, role: user.role }));
    return responseReturn(res, 200, { message: "Mot de passe modifié" });
  };

  logout = (req, res) => {
    clearAuthCookie(res);
    return responseReturn(res, 200, { message: "Déconnexion réussie" });
  };
}

module.exports = new authControllers();
