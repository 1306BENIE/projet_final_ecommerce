const jwt = require("jsonwebtoken");
const { isValidObjectId } = require("mongoose");
const customerModel = require("../models/customerModel");

const verify = (token) => {
  try {
    return jwt.verify(token, process.env.TOKEN_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
};

// Client dont le jeton est valide, ou null. Le client est relu en base : un
// compte supprimé, ou un jeton émis avant un changement de mot de passe
// (tokenVersion différent), est refusé. Un jeton vendeur ou admin aussi.
const customerFromToken = async (token) => {
  const decoded = token && verify(token);
  if (!decoded || decoded.role !== "customer" || !isValidObjectId(decoded.id)) return null;
  const customer = await customerModel.findById(decoded.id).lean();
  if (!customer || (customer.tokenVersion ?? 0) !== (decoded.tv ?? 0)) return null;
  return customer;
};

// { id, role } d'un jeton admin ou vendeur valide, ou null.
const staffFromToken = (token) => {
  const decoded = token && verify(token);
  if (!decoded || !["admin", "seller"].includes(decoded.role) || !isValidObjectId(decoded.id)) return null;
  return { id: String(decoded.id), role: decoded.role };
};

module.exports = { customerFromToken, staffFromToken };
