// Erreur « prévue » levée par un service (stock épuisé, paiement indisponible...).
// errorHandler renvoie son statut et son message au client ; toute autre erreur
// reste une 500 sans détail.
class HttpError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

module.exports = HttpError;
