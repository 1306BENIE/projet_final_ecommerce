const responseReturn = require("../../utiles/response");
const analytics = require("../../services/analytics");

class analyticsController {
  // GET /api/admin/analytics?from=&to=&granularity= — toute la plateforme.
  admin_get = async (req, res) => {
    const report = await analytics.report({}, req.validQuery);
    return responseReturn(res, 200, report);
  };

  // GET /api/seller/analytics?from=&to=&granularity= — la boutique du vendeur
  // connecté. Tous statuts : un vendeur suspendu garde l'accès à son historique.
  seller_get = async (req, res) => {
    const report = await analytics.report({ sellerId: req.id }, req.validQuery);
    return responseReturn(res, 200, report);
  };
}

module.exports = new analyticsController();
