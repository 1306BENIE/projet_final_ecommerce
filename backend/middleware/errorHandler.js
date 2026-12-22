const HttpError = require("../utiles/httpError");

// Route inconnue : réponse JSON plutôt que la page HTML par défaut d'Express.
const notFound = (req, res) => {
  res.status(404).json({ error: "Ressource introuvable" });
};

// Filet de sécurité final : toute erreur non gérée arrive ici (Express 5 y
// transmet aussi les promesses rejetées). Aucun détail interne n'est renvoyé.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ ...err.details, error: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Corps de requête JSON invalide" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Requête trop volumineuse" });
  }
  console.error(err);
  res.status(500).json({ error: "Erreur interne du serveur" });
};

module.exports = { notFound, errorHandler };
