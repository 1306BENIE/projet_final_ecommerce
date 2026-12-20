const responseReturn = require("../../utiles/response");
const sellerModel = require("../../models/sellerModel");
const productModel = require("../../models/productModel");

const { SELLER_STATUSES } = sellerModel;
const NOT_FOUND = "Vendeur introuvable";

// Champs affichés dans les listes de l'admin (jamais le mot de passe : select false).
const LIST_FIELDS = "name email image status payment shopInfo createdAt statusUpdatedAt";

const ALREADY = {
  active: "Ce vendeur est déjà actif",
  deactive: "Ce vendeur est déjà désactivé",
};

// Gestion des vendeurs par l'administrateur.
// Toutes les routes passent par authMiddleware + requireRole("admin").
class adminSellerController {
  // GET /api/admin/sellers?status=pending&page=1&parPage=5&searchValue=ami
  sellers_get = async (req, res) => {
    const { status } = req.query;
    if (!SELLER_STATUSES.includes(status)) {
      return responseReturn(res, 400, { error: "Statut invalide (pending, active ou deactive)" });
    }
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const parPage = Math.min(Math.max(parseInt(req.query.parPage, 10) || 5, 1), 50);
    const searchValue = typeof req.query.searchValue === "string" ? req.query.searchValue.trim() : "";

    const filter = { status };
    if (searchValue) {
      const pattern = { $regex: searchValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      filter.$or = [{ name: pattern }, { email: pattern }, { "shopInfo.shopName": pattern }];
    }

    const [sellers, totalSeller] = await Promise.all([
      sellerModel
        .find(filter)
        .select(LIST_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage)
        .lean(),
      sellerModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, { sellers, totalSeller });
  };

  // GET /api/admin/seller/:id
  seller_get = async (req, res) => {
    const [seller, productCount] = await Promise.all([
      sellerModel.findById(req.params.id).select("-shopSlug").populate("statusUpdatedBy", "name").lean(),
      productModel.countDocuments({ sellerId: req.params.id }),
    ]);
    if (!seller) return responseReturn(res, 404, { error: NOT_FOUND });
    return responseReturn(res, 200, { seller: { ...seller, productCount } });
  };

  // PUT /api/admin/seller/:id/status { status, reason } (validé par zod)
  seller_status_update = async (req, res) => {
    const { status, reason } = req.body;
    const seller = await sellerModel.findById(req.params.id).lean();
    if (!seller) return responseReturn(res, 404, { error: NOT_FOUND });
    if (seller.status === status) return responseReturn(res, 409, { error: ALREADY[status] });
    // Un vendeur actif apparaît dans la boutique : il lui faut une boutique identifiable.
    if (status === "active" && !seller.shopInfo?.shopName) {
      return responseReturn(res, 409, {
        error: "Le vendeur doit renseigner sa boutique dans son profil avant d'être activé",
      });
    }

    // Mise à jour conditionnelle : si un autre admin a changé le statut entre la
    // lecture et l'écriture, rien n'est écrasé.
    const update = {
      $set: { status, statusUpdatedAt: new Date(), statusUpdatedBy: req.id },
      ...(reason ? {} : { $unset: { statusReason: 1 } }),
    };
    if (reason) update.$set.statusReason = reason;

    const updated = await sellerModel
      .findOneAndUpdate({ _id: seller._id, status: seller.status }, update, { new: true })
      .select("-shopSlug")
      .populate("statusUpdatedBy", "name")
      .lean();
    if (!updated) {
      return responseReturn(res, 409, { error: "Le statut a changé entre-temps, rechargez la page" });
    }

    const productCount = await productModel.countDocuments({ sellerId: seller._id });
    const message = status === "active" ? "Vendeur activé" : "Vendeur désactivé";
    return responseReturn(res, 200, { seller: { ...updated, productCount }, message });
  };
}

module.exports = new adminSellerController();
