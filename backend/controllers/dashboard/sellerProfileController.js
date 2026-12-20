const responseReturn = require("../../utiles/response");
const { uploadImage, destroyImage, publicIdFromUrl } = require("../../utiles/cloudinary");
const { parseImageForm, removeTempFiles, slugify } = require("../../utiles/upload");
const { publicUser } = require("../../utiles/publicUser");
const sellerModel = require("../../models/sellerModel");

const PROFILE_FOLDER = "profile";
const SHOP_TAKEN = "Ce nom de boutique est déjà utilisé par un autre vendeur";
const SESSION_INVALID = "Session invalide, veuillez vous reconnecter";

// Profil du vendeur connecté : toujours req.id, accessible quel que soit son
// statut (un vendeur en attente doit pouvoir compléter sa boutique).
class sellerProfileController {
  // PUT /api/seller/profile-image (multipart : image)
  profile_image_upload = async (req, res) => {
    let form;
    try {
      form = await parseImageForm(req, { maxFiles: 1 });
    } catch (error) {
      return responseReturn(res, error.status || 400, { error: error.message });
    }
    const { files } = form;
    const image = files.image?.[0];

    let uploaded = null;
    try {
      if (!image) return responseReturn(res, 400, { error: "Aucune image envoyée" });
      const seller = await sellerModel.findById(req.id);
      if (!seller) return responseReturn(res, 401, { error: SESSION_INVALID });

      const previousId = seller.imagePublicId || publicIdFromUrl(seller.image);
      uploaded = await uploadImage(image.filepath, PROFILE_FOLDER);
      seller.image = uploaded.url;
      seller.imagePublicId = uploaded.publicId;
      await seller.save();
      // L'ancienne photo n'est supprimée qu'une fois la nouvelle enregistrée.
      if (previousId) await destroyImage(previousId);

      return responseReturn(res, 200, { userInfo: publicUser(seller), message: "Photo de profil mise à jour" });
    } catch (error) {
      if (uploaded) await destroyImage(uploaded.publicId);
      throw error;
    } finally {
      await removeTempFiles(files);
    }
  };

  // PUT /api/seller/shop-info (JSON validé par zod)
  shop_info_update = async (req, res) => {
    const shopSlug = slugify(req.body.shopName);
    if (!shopSlug) {
      return responseReturn(res, 400, { error: "Le nom de la boutique doit contenir des lettres ou des chiffres" });
    }
    if (await sellerModel.exists({ shopSlug, _id: { $ne: req.id } })) {
      return responseReturn(res, 409, { error: SHOP_TAKEN });
    }

    try {
      const seller = await sellerModel.findByIdAndUpdate(
        req.id,
        { shopInfo: req.body, shopSlug },
        { new: true, runValidators: true }
      );
      if (!seller) return responseReturn(res, 401, { error: SESSION_INVALID });
      return responseReturn(res, 200, { userInfo: publicUser(seller), message: "Boutique enregistrée" });
    } catch (error) {
      // Deux vendeurs qui prennent le même nom au même moment : l'index unique tranche.
      if (error.code === 11000) return responseReturn(res, 409, { error: SHOP_TAKEN });
      throw error;
    }
  };
}

module.exports = new sellerProfileController();
