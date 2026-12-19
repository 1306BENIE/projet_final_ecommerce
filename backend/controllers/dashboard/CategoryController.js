const responseReturn = require("../../utiles/response");
const cloudinary = require("../../utiles/cloudinary");
const { parseImageForm, removeTempFile, slugify } = require("../../utiles/upload");
const categoryModel = require("../../models/categoryModel");

class categoryController {
  // POST /api/category-add (multipart : name, image) — admin
  add_category = async (req, res) => {
    let fields, files;
    try {
      ({ fields, files } = await parseImageForm(req));
    } catch (error) {
      return responseReturn(res, error.status || 400, { error: error.message });
    }

    const { image } = files;
    try {
      const name = typeof fields.name === "string" ? fields.name.trim() : "";
      if (!name || !image) {
        return responseReturn(res, 400, {
          error: "Le nom et une image (JPEG, PNG, WebP ou GIF) sont obligatoires",
        });
      }
      if (name.length > 50) {
        return responseReturn(res, 400, { error: "Nom trop long (50 caractères maximum)" });
      }
      const slug = slugify(name);
      if (!slug) {
        return responseReturn(res, 400, { error: "Le nom doit contenir des lettres ou des chiffres" });
      }
      if (await categoryModel.exists({ slug })) {
        return responseReturn(res, 409, { error: "Cette catégorie existe déjà" });
      }

      const result = await cloudinary.uploader.upload(image.filepath, { folder: "categorys" });
      const category = await categoryModel.create({ name, slug, image: result.secure_url });
      return responseReturn(res, 201, { category, message: "Catégorie ajoutée avec succès" });
    } catch (error) {
      if (error.code === 11000) {
        return responseReturn(res, 409, { error: "Cette catégorie existe déjà" });
      }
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
}

module.exports = new categoryController();
