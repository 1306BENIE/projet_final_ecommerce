const responseReturn = require("../../utiles/response");
const { uploadImage, destroyImage, publicIdFromUrl } = require("../../utiles/cloudinary");
const { parseImageForm, removeTempFile, slugify } = require("../../utiles/upload");
const categoryModel = require("../../models/categoryModel");
const { countProductsInCategory } = require("../../services/categoryUsage");

const CATEGORY_FOLDER = "categorys";
const DUPLICATE = "Une catégorie avec ce nom existe déjà";

// Valide le nom envoyé dans le formulaire. Renvoie { name, slug } ou { error }.
const readCategoryName = (rawName) => {
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) return { error: "Le nom de la catégorie est obligatoire" };
  if (name.length > 50) return { error: "Nom trop long (50 caractères maximum)" };
  const slug = slugify(name);
  if (!slug) return { error: "Le nom doit contenir des lettres ou des chiffres" };
  return { name, slug };
};

const imageIdOf = (category) => category.imagePublicId || publicIdFromUrl(category.image);

class categoryController {
  // POST /api/category-add (multipart : name, image) — admin
  add_category = async (req, res) => {
    let fields, files;
    try {
      ({ fields, files } = await parseImageForm(req));
    } catch (error) {
      return responseReturn(res, error.status || 400, { error: error.message });
    }

    const image = files.image?.[0];
    let uploaded = null;
    try {
      const { name, slug, error } = readCategoryName(fields.name);
      if (error) return responseReturn(res, 400, { error });
      if (!image) {
        return responseReturn(res, 400, { error: "Une image (JPEG, PNG, WebP ou GIF) est obligatoire" });
      }
      if (await categoryModel.exists({ slug })) {
        return responseReturn(res, 409, { error: DUPLICATE });
      }

      uploaded = await uploadImage(image.filepath, CATEGORY_FOLDER);
      const category = await categoryModel.create({
        name,
        slug,
        image: uploaded.url,
        imagePublicId: uploaded.publicId,
      });
      return responseReturn(res, 201, { category, message: "Catégorie ajoutée avec succès" });
    } catch (error) {
      // L'image est déjà sur Cloudinary mais la catégorie n'a pas été créée.
      if (uploaded) await destroyImage(uploaded.publicId);
      if (error.code === 11000) return responseReturn(res, 409, { error: DUPLICATE });
      throw error; // → gestionnaire d'erreurs central (500 générique)
    } finally {
      await removeTempFile(image);
    }
  };

  // GET /api/category-get?page=1&parPage=5&searchValue=chaus — admin, vendeur
  get_category = async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const parPage = Math.min(Math.max(parseInt(req.query.parPage, 10) || 5, 1), 50);
    // ?searchValue=a&searchValue=b donne un tableau : on n'accepte qu'une chaîne.
    const searchValue = typeof req.query.searchValue === "string" ? req.query.searchValue.trim() : "";

    // Recherche partielle, insensible à la casse ; les caractères spéciaux sont échappés.
    const filter = searchValue
      ? {
          name: {
            $regex: searchValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i",
          },
        }
      : {};

    const [categorys, totalCategory] = await Promise.all([
      categoryModel
        .find(filter)
        // _id départage les dates identiques : sans lui, une catégorie peut
        // apparaître sur deux pages et une autre sur aucune.
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * parPage)
        .limit(parPage),
      categoryModel.countDocuments(filter),
    ]);
    return responseReturn(res, 200, { categorys, totalCategory });
  };

  // PUT /api/category-update/:id (multipart : name, image facultative) — admin
  update_category = async (req, res) => {
    let fields, files;
    try {
      ({ fields, files } = await parseImageForm(req));
    } catch (error) {
      return responseReturn(res, error.status || 400, { error: error.message });
    }

    const image = files.image?.[0];
    let uploaded = null;
    try {
      const { name, slug, error } = readCategoryName(fields.name);
      if (error) return responseReturn(res, 400, { error });

      const category = await categoryModel.findById(req.params.id);
      if (!category) return responseReturn(res, 404, { error: "Catégorie introuvable" });

      if (await categoryModel.exists({ slug, _id: { $ne: category._id } })) {
        return responseReturn(res, 409, { error: DUPLICATE });
      }

      const previousImageId = image ? imageIdOf(category) : null;
      if (image) {
        uploaded = await uploadImage(image.filepath, CATEGORY_FOLDER);
        category.image = uploaded.url;
        category.imagePublicId = uploaded.publicId;
      }
      category.name = name;
      category.slug = slug;
      await category.save();

      // Ancienne image supprimée seulement une fois la nouvelle enregistrée.
      if (previousImageId) await destroyImage(previousImageId);

      return responseReturn(res, 200, { category, message: "Catégorie mise à jour" });
    } catch (error) {
      if (uploaded) await destroyImage(uploaded.publicId);
      if (error.code === 11000) return responseReturn(res, 409, { error: DUPLICATE });
      throw error;
    } finally {
      await removeTempFile(image);
    }
  };

  // DELETE /api/category/:id — admin
  delete_category = async (req, res) => {
    const category = await categoryModel.findById(req.params.id);
    if (!category) return responseReturn(res, 404, { error: "Catégorie introuvable" });

    const productCount = await countProductsInCategory(category._id);
    if (productCount > 0) {
      return responseReturn(res, 409, {
        error: `Impossible de supprimer : ${productCount} produit(s) utilisent cette catégorie`,
      });
    }

    await category.deleteOne();
    await destroyImage(imageIdOf(category));
    return responseReturn(res, 200, {
      categoryId: category._id,
      message: "Catégorie supprimée",
    });
  };
}

module.exports = new categoryController();
