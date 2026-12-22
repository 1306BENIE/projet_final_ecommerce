const responseReturn = require("../../utiles/response");
const banners = require("../../services/banners");
const { sellerBannerFieldsSchema } = require("../../validators/bannerSchemas");
const { withBannerForm } = require("./bannerForm");

class sellerBannerController {
  // GET /api/seller/banners — ses bannières, tous statuts.
  banners_get = async (req, res) => {
    return responseReturn(res, 200, await banners.sellerList(req.id));
  };

  // POST /api/seller/banners (multipart : title, productId, image) — vendeur actif.
  banner_add = async (req, res) => {
    const { error, result } = await withBannerForm(req, sellerBannerFieldsSchema, (fields, file) =>
      banners.sellerCreate(req.id, fields, file)
    );
    if (error) return responseReturn(res, error.status, error.body);
    return responseReturn(res, 201, { banner: result, message: "Bannière envoyée : elle sera diffusée après validation" });
  };

  // PUT /api/seller/banners/:id (multipart : title, productId, image facultative) — vendeur actif.
  banner_update = async (req, res) => {
    const { error, result } = await withBannerForm(req, sellerBannerFieldsSchema, (fields, file) =>
      banners.sellerUpdate(req.id, req.params.id, fields, file)
    );
    if (error) return responseReturn(res, error.status, error.body);
    const message = result.changed ? "Bannière modifiée : elle repasse en validation" : "Aucune modification";
    return responseReturn(res, 200, { banner: result.banner, message });
  };

  // DELETE /api/seller/banners/:id — vendeur actif.
  banner_delete = async (req, res) => {
    const bannerId = await banners.sellerDelete(req.id, req.params.id);
    return responseReturn(res, 200, { bannerId, message: "Bannière supprimée" });
  };
}

module.exports = new sellerBannerController();
