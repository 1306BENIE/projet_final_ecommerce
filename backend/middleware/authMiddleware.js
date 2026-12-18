const jwt = require("jsonwebtoken");

const authMiddleware = async (req, res, next) => {
  const { accessToken } = req.cookies;
  if (!accessToken) {
    return res.status(409).json({ error: "Veuillez d'abord vous connecter" });
  } else {
    try {
      const deCodedToken = await jwt.verify(
        accessToken,
        process.env.TOKEN_SECRET
      );
      req.role = deCodedToken.role;
      req.id = deCodedToken.id;
      next();
    } catch (error) {
      return res.status(409).json({ error: "Veuillez vous connecter" });
    }
  }
};

module.exports = authMiddleware;
