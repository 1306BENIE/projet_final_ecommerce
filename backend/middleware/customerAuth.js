const { CUSTOMER_COOKIE, clearCustomerCookie } = require("../utiles/authCookie");
const { customerFromToken } = require("../utiles/session");

// Session client (cookie customerToken). Le client est relu en base à chaque
// requête : un compte supprimé ou un jeton émis avant un changement de mot de
// passe (tokenVersion différent) est refusé immédiatement.
// L'identité vient TOUJOURS du jeton : req.customer, jamais un userId envoyé.
const customerAuth = async (req, res, next) => {
  const token = req.cookies?.[CUSTOMER_COOKIE];
  if (!token) {
    return res.status(401).json({ error: "Veuillez vous connecter" });
  }
  const customer = await customerFromToken(token);
  if (!customer) {
    clearCustomerCookie(res);
    return res.status(401).json({ error: "Session expirée, veuillez vous reconnecter" });
  }
  req.customer = customer;
  next();
};

module.exports = customerAuth;
