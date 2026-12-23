const crypto = require("crypto");
const responseReturn = require("../../utiles/response");
const { uploadImage, destroyImage } = require("../../utiles/cloudinary");
const { parseImageForm, removeTempFiles, slugify } = require("../../utiles/upload");
const productModel = require("../../models/productModel");
const reviewModel = require("../../models/reviewModel");
const categoryModel = require("../../models/categoryModel");
const { deleteBannersOfProduct } = require("../../services/banners");
const { productFieldsSchema } = require("../../validators/productSchemas");

const { MAX_IMAGES } = productModel.PRODUCT_LIMITS;
const PRODUCT_FOLDER = "products";
const NOT_FOUND = "Produit introuvable";
const UNKNOWN_CATEGORY = "Catégorie introuvable";

// Règle de propriété : TOUTE requête sur un produit passe par ce filtre.
// Le produit d'un autre vendeur répond 404, comme s'il n'existait pas.
const ownProduct = (req, extra = {}) => ({ _id: req.params.id, sellerId: req.id, ...extra });

const withCategory = (query) => query.populate("categoryId", "name");

// Slug public unique : "basket-running-3fa9c21b". Le suffixe aléatoire évite
// les collisions entre vendeurs et reste identique quand le produit est renommé.
const makeSlug = (name, suffix = crypto.randomBytes(4).toString("hex")) =>
  `${slugify(name).slice(0, 80).replace(/-+$/, "") || "produit"}-${suffix}`;
const slugSuffix = (slug) => slug.slice(slug.lastIndexOf("-") + 1);

const destroyImages = (images) => Promise.all(images.map((image) => destroyImage(image.publicId)));

// Envoie les images en parallèle. Si une seule échoue, celles déjà envoyées
// sont supprimées : jamais d'image orpheline sur Cloudinary.
const uploadAll = async (files) => {
  const results = await Promise.allSettled(files.map((file) => uploadImage(file.filepath, PRODUCT_FOLDER)));
  const uploaded = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
  const failure = results.find((r) => r.status === "rejected");
  if (failure) {
    await destroyImages(uploaded);
    throw failure.reason;
  }
  return uploaded;
};

// Lit le formulaire multipart ; renvoie null si la réponse 400 a déjà été envoyée.
const readForm = async (req, res, maxFiles) => {
  try {
    return await parseImageForm(req, { maxFiles });
  } catch (error) {
    responseReturn(res, error.status || 400, { error: error.message });
    return null;
  }
};

class productController {
  // POST /api/product-add (multipart : champs + images[1..6]) — vendeur actif
  add_product = async (req, res) => {
    const form = await readForm(req, res, MAX_IMAGES);
    if (!form) return undefined;
    const { fields, files } = form;
    const images = files.images || [];

    let uploaded = [];
    try {
      const parsed = productFieldsSchema.safeParse(fields);
      if (!parsed.success) return responseReturn(res, 400, { error: parsed.error.issues[0].message });
      if (images.length === 0) {
        return responseReturn(res, 400, { error: "Au moins une image est obligatoire" });
      }
      if (!(await categoryModel.exists({ _id: parsed.data.categoryId }))) {
        return responseReturn(res, 400, { error: UNKNOWN_CATEGORY });
      }

      uploaded = await uploadAll(images);
      const product = await productModel.create({
        ...parsed.data,
        sellerId: req.id,
        slug: makeSlug(parsed.data.name),
        images: uploaded,
      });
      await product.populate("categoryId", "name");
      return responseReturn(res, 201, { product, message: "Produit ajouté avec succès" });
    } catch (error) {
      await destroyImages(uploaded);
      throw error; // → gestionnaire d'erreurs central (500 générique)
    } finally {
      await removeTempFiles(files);
    }
  };

  // GET /api/products-get?page=1&parPage=5&searchValue=nike&discounted=true — vendeur
  products_get = async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const parPage = Math.min(Math.max(parseInt(req.query.parPage, 10) || 5, 1), 50);
    const searchValue = typeof req.query.searchValue === "string" ? req.query.searchValue.trim() : "";

    const filter = { sellerId: req.id };
    if (searchValue) {
      const pattern = { $regex: searchValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      filter.$or = [{ name: pattern }, { brand: pattern }];
    }
    if (req.query.discounted === "true") filter.discount = { $gt: 0 };

    const [products, totalProduct] = await Promise.all([
      withCategory(
        productModel
          .find(filter)
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * parPage)
          .limit(parPage)
      ).lean(),
      productModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, { products, totalProduct });
  };

  // GET /api/product-get/:id — vendeur (ses produits uniquement)
  product_get = async (req, res) => {
    const product = await withCategory(productModel.findOne(ownProduct(req))).lean();
    if (!product) return responseReturn(res, 404, { error: NOT_FOUND });
    return responseReturn(res, 200, { product });
  };

  // PUT /api/product-update/:id (JSON validé par zod) — vendeur actif
  product_update = async (req, res) => {
    const product = await productModel.findOne(ownProduct(req));
    if (!product) return responseReturn(res, 404, { error: NOT_FOUND });

    const { name, categoryId } = req.body;
    if (categoryId !== String(product.categoryId) && !(await categoryModel.exists({ _id: categoryId }))) {
      return responseReturn(res, 400, { error: UNKNOWN_CATEGORY });
    }

    if (name !== product.name) product.slug = makeSlug(name, slugSuffix(product.slug));
    product.set(req.body);
    await product.save();
    await product.populate("categoryId", "name");
    return responseReturn(res, 200, { product, message: "Produit mis à jour" });
  };

  // DELETE /api/product/:id — vendeur actif
  product_delete = async (req, res) => {
    const product = await productModel.findOneAndDelete(ownProduct(req));
    if (!product) return responseReturn(res, 404, { error: NOT_FOUND });
    // Ses avis et ses bannières disparaissent avec lui (les commandes gardent
    // leur copie du produit).
    await Promise.all([
      destroyImages(product.images),
      reviewModel.deleteMany({ productId: product._id }),
      deleteBannersOfProduct(product._id),
    ]);
    return responseReturn(res, 200, { productId: product._id, message: "Produit supprimé" });
  };

  // POST /api/product/:id/images (multipart : images[]) — vendeur actif
  images_add = async (req, res) => {
    const form = await readForm(req, res, MAX_IMAGES);
    if (!form) return undefined;
    const { files } = form;
    const images = files.images || [];

    let uploaded = [];
    try {
      if (images.length === 0) return responseReturn(res, 400, { error: "Aucune image envoyée" });

      const current = await productModel.findOne(ownProduct(req)).select("images").lean();
      if (!current) return responseReturn(res, 404, { error: NOT_FOUND });
      const remaining = MAX_IMAGES - current.images.length;
      if (images.length > remaining) {
        return responseReturn(res, 400, {
          error: `${MAX_IMAGES} images maximum par produit (encore ${remaining} possible(s))`,
        });
      }

      uploaded = await uploadAll(images);
      // Ajout atomique et conditionnel : « images.(6 - n) n'existe pas » garantit
      // qu'après l'ajout il y aura au plus 6 images, même si deux requêtes arrivent
      // en même temps.
      const product = await withCategory(
        productModel.findOneAndUpdate(
          ownProduct(req, { [`images.${MAX_IMAGES - images.length}`]: { $exists: false } }),
          { $push: { images: { $each: uploaded } } },
          { new: true }
        )
      );
      if (!product) {
        await destroyImages(uploaded);
        uploaded = [];
        return responseReturn(res, 409, { error: "Le produit a été modifié entre-temps, rechargez la page" });
      }
      return responseReturn(res, 200, { product, message: "Image(s) ajoutée(s)" });
    } catch (error) {
      await destroyImages(uploaded);
      throw error;
    } finally {
      await removeTempFiles(files);
    }
  };

  // PUT /api/product/:id/images/:imageId (multipart : image) — vendeur actif
  image_replace = async (req, res) => {
    const form = await readForm(req, res, 1);
    if (!form) return undefined;
    const { files } = form;
    const image = files.image?.[0];
    const { imageId } = req.params;

    let uploaded = null;
    try {
      if (!image) return responseReturn(res, 400, { error: "Aucune image envoyée" });
      if (!(await productModel.exists(ownProduct(req, { "images._id": imageId })))) {
        return responseReturn(res, 404, { error: "Image introuvable" });
      }

      uploaded = await uploadImage(image.filepath, PRODUCT_FOLDER);
      // new: false → on récupère l'ancienne version pour supprimer l'ancienne image.
      const before = await productModel.findOneAndUpdate(
        ownProduct(req, { "images._id": imageId }),
        { $set: { "images.$.url": uploaded.url, "images.$.publicId": uploaded.publicId } },
        { new: false }
      );
      if (!before) {
        await destroyImage(uploaded.publicId);
        uploaded = null;
        return responseReturn(res, 404, { error: "Image introuvable" });
      }
      await destroyImage(before.images.id(imageId).publicId);

      const product = await withCategory(productModel.findOne(ownProduct(req)));
      return responseReturn(res, 200, { product, message: "Image remplacée" });
    } catch (error) {
      if (uploaded) await destroyImage(uploaded.publicId);
      throw error;
    } finally {
      await removeTempFiles(files);
    }
  };

  // DELETE /api/product/:id/images/:imageId — vendeur actif
  image_delete = async (req, res) => {
    const { imageId } = req.params;
    // Retrait atomique, seulement s'il reste au moins 2 images (« images.1 existe ») :
    // un produit n'est jamais sans image, même avec deux suppressions simultanées.
    const before = await productModel.findOneAndUpdate(
      ownProduct(req, { "images._id": imageId, "images.1": { $exists: true } }),
      { $pull: { images: { _id: imageId } } },
      { new: false }
    );
    if (!before) {
      const exists = await productModel.exists(ownProduct(req, { "images._id": imageId }));
      return exists
        ? responseReturn(res, 400, { error: "Un produit doit garder au moins une image" })
        : responseReturn(res, 404, { error: "Image introuvable" });
    }
    await destroyImage(before.images.id(imageId).publicId);

    const product = await withCategory(productModel.findOne(ownProduct(req)));
    return responseReturn(res, 200, { product, message: "Image supprimée" });
  };
}

module.exports = new productController();
