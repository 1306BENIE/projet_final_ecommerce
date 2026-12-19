const jwt = require("jsonwebtoken");

// Vérifie le cookie de session et expose l'identité dans req.id / req.role.
// L'identité vient TOUJOURS du jeton, jamais du body ou des paramètres.
const authMiddleware = (req, res, next) => {
  const { accessToken } = req.cookies;
  if (!accessToken) {
    return res.status(401).json({ error: "Veuillez vous connecter" });
  }
  try {
    const decoded = jwt.verify(accessToken, process.env.TOKEN_SECRET);
    req.id = decoded.id;
    req.role = decoded.role;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Session expirée, veuillez vous reconnecter" });
  }
};

module.exports = authMiddleware;
