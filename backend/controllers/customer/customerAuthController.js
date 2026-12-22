const customerModel = require("../../models/customerModel");
const responseReturn = require("../../utiles/response");
const createToken = require("../../utiles/tokenCreate");
const { setCustomerCookie, clearCustomerCookie } = require("../../utiles/authCookie");
const { INVALID_CREDENTIALS, hashPassword, checkPassword } = require("../../utiles/passwords");

const EMAIL_TAKEN = "Un compte existe déjà avec cet email";

// Données renvoyées à la boutique sur le client connecté (jamais le mot de passe).
const publicCustomer = (customer) => ({
  _id: customer._id,
  name: customer.name,
  email: customer.email,
  role: customer.role,
});

// Ouvre une session : le jeton porte la version des sessions du client.
const startSession = async (res, customer) => {
  const token = await createToken({ id: String(customer._id), role: "customer", tv: customer.tokenVersion ?? 0 });
  setCustomerCookie(res, token);
};

class customerAuthController {
  // POST /api/customer/register
  register = async (req, res) => {
    const { name, email, password } = req.body;
    if (await customerModel.exists({ email })) {
      return responseReturn(res, 409, { error: EMAIL_TAKEN });
    }
    let customer;
    try {
      customer = await customerModel.create({ name, email, password: await hashPassword(password), method: "manually" });
    } catch (error) {
      // Deux inscriptions simultanées : l'index unique sur l'email tranche.
      if (error.code === 11000) return responseReturn(res, 409, { error: EMAIL_TAKEN });
      throw error;
    }
    await startSession(res, customer);
    return responseReturn(res, 201, { message: "Bienvenue ! Votre compte est créé.", userInfo: publicCustomer(customer) });
  };

  // POST /api/customer/login
  login = async (req, res) => {
    const { email, password } = req.body;
    const customer = await customerModel.findOne({ email }).select("+password");
    const isMatch = await checkPassword(password, customer);
    if (!customer || !isMatch) {
      return responseReturn(res, 401, { error: INVALID_CREDENTIALS });
    }
    await startSession(res, customer);
    return responseReturn(res, 200, { message: "Connexion réussie !", userInfo: publicCustomer(customer) });
  };

  // GET /api/customer/me — client de la session (customerAuth l'a déjà relu en base).
  me = (req, res) => responseReturn(res, 200, { userInfo: publicCustomer(req.customer) });

  // PUT /api/customer/password — déconnecte tous les autres appareils.
  change_password = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const customer = await customerModel.findById(req.customer._id).select("+password");
    if (!(await checkPassword(oldPassword, customer))) {
      // 400 et non 401 : la session reste valide, seule la saisie est fausse.
      return responseReturn(res, 400, { error: "Ancien mot de passe incorrect" });
    }
    customer.password = await hashPassword(newPassword);
    // Tous les jetons émis jusqu'ici deviennent invalides...
    customer.tokenVersion = (customer.tokenVersion ?? 0) + 1;
    await customer.save();
    // ... sauf la session en cours, qui reçoit un nouveau jeton.
    await startSession(res, customer);
    return responseReturn(res, 200, { message: "Mot de passe modifié. Vos autres appareils ont été déconnectés." });
  };

  // POST /api/customer/logout — sans session requise (efface le cookie quoi qu'il arrive).
  logout = (req, res) => {
    clearCustomerCookie(res);
    return responseReturn(res, 200, { message: "Déconnexion réussie" });
  };
}

module.exports = new customerAuthController();
