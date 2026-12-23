const responseReturn = require("../../utiles/response");
const banners = require("../../services/banners");
const { adminBannerFieldsSchema } = require("../../validators/bannerSchemas");
const { withBannerForm } = require("./bannerForm");

class adminBannerController {
  // GET /api/admin/banners?status=pending&page=1&parPage=10
  banners_get = async (req, res) => {
    return responseReturn(res, 200, await banners.adminList(req.validQuery));
  };

  // POST /api/admin/banners (multipart) — diffusée sans validation.
  banner_add = async (req, res) => {
    const { error, result } = await withBannerForm(req, adminBannerFieldsSchema, (fields, file) =>
      banners.adminCreate(req.id, fields, file)
    );
    if (error) return responseReturn(res, error.status, error.body);
    return responseReturn(res, 201, { banner: result, message: "Bannière ajoutée" });
  };

  // PUT /api/admin/banners/:id (multipart, image facultative) — ses propres bannières.
  banner_update = async (req, res) => {
    const { error, result } = await withBannerForm(req, adminBannerFieldsSchema, (fields, file) =>
      banners.adminUpdate(req.params.id, fields, file)
    );
    if (error) return responseReturn(res, error.status, error.body);
    return responseReturn(res, 200, { banner: result, message: "Bannière modifiée" });
  };

  // POST /api/admin/banners/:id/approve { revision, position, startsOn, endsOn }
  approve = async (req, res) => {
    const banner = await banners.approve(req.id, req.params.id, req.body);
    return responseReturn(res, 200, { banner, message: "Bannière approuvée" });
  };

  // POST /api/admin/banners/:id/reject { reason }
  reject = async (req, res) => {
    const banner = await banners.reject(req.id, req.params.id, req.body.reason);
    return responseReturn(res, 200, { banner, message: "Bannière refusée" });
  };

  // PUT /api/admin/banners/:id/schedule { position, startsOn, endsOn }
  schedule = async (req, res) => {
    const banner = await banners.schedule(req.params.id, req.body);
    return responseReturn(res, 200, { banner, message: "Diffusion mise à jour" });
  };

  // DELETE /api/admin/banners/:id
  banner_delete = async (req, res) => {
    const bannerId = await banners.adminDelete(req.params.id);
    return responseReturn(res, 200, { bannerId, message: "Bannière supprimée" });
  };
}

module.exports = new adminBannerController();
