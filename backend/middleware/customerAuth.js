const jwt = require("jsonwebtoken");
const { isValidObjectId } = require("mongoose");
const customerModel = require("../models/customerModel");
const { CUSTOMER_COOKIE, clearCustomerCookie } = require("../utiles/authCookie");

const EXPIRED = "Session expirée, veuillez vous reconnecter";

// Session client (cookie customerToken). Le client est relu en base à chaque
// requête : un compte supprimé ou un jeton émis avant un changement de mot de
// passe (tokenVersion différent) est refusé immédiatement.
// L'identité vient TOUJOURS du jeton : req.customer, jamais un userId envoyé.
const customerAuth = async (req, res, next) => {
  const token = req.cookies?.[CUSTOMER_COOKIE];
  if (!token) {
    return res.status(401).json({ error: "Veuillez vous connecter" });
  }

  const reject = () => {
    clearCustomerCookie(res);
    return res.status(401).json({ error: EXPIRED });
  };

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.TOKEN_SECRET, { algorithms: ["HS256"] });
  } catch {
    return reject();
  }
  // Un jeton vendeur ou admin placé dans ce cookie n'ouvre pas la boutique.
  if (decoded.role !== "customer" || !isValidObjectId(decoded.id)) return reject();

  const customer = await customerModel.findById(decoded.id).lean();
  if (!customer || (customer.tokenVersion ?? 0) !== (decoded.tv ?? 0)) return reject();

  req.customer = customer;
  next();
};

module.exports = customerAuth;
