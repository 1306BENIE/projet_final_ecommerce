const { isValidObjectId } = require("mongoose");

// Refuse en 400 un identifiant mal formé dans l'URL (ex. /category/abc),
// au lieu de laisser MongoDB lever une erreur de conversion.
const validateObjectId =
  (param = "id") =>
  (req, res, next) => {
    if (!isValidObjectId(req.params[param])) {
      return res.status(400).json({ error: "Identifiant invalide" });
    }
    next();
  };

module.exports = validateObjectId;
