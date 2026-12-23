const responseReturn = require("../../utiles/response");
const { publicBanners } = require("../../services/banners");

class bannerController {
  // GET /api/home/banners — public : carrousel de l'accueil de la boutique.
  banners = async (req, res) => {
    return responseReturn(res, 200, { banners: await publicBanners() });
  };
}

module.exports = new bannerController();
