const formidable = require("formidable");
const responseReturn = require("../../utiles/response");
const cloudinary = require("cloudinary").v2;
const categoryModel = require("../../models/categoryModel");

class categoryController {
  add_category = async (req, res) => {
    const form = formidable();
    form.parse(req, async (err, fields, files) => {
      if (err) {
        return responseReturn(res, 400, { error: "Quelque chose s'est mal passé" });
      }
      let { name } = fields;
      let { image } = files;
      name = (name || "").trim();
      if (!name || !image) {
        return responseReturn(res, 400, {
          error: "Le nom et l'image de la catégorie sont obligatoires",
        });
      }
      const slug = name.split(" ").join("-").toLowerCase();

      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });
      try {
        const result = await cloudinary.uploader.upload(image.filepath, {
          folder: "categorys",
        });
        if (result) {
          const category = await categoryModel.create({
            name,
            slug,
            image: result.url,
          });
          responseReturn(res, 201, {
            category,
            message: "Catégorie ajoutée avec succès",
          });
        } else {
          responseReturn(res, 404, {
            error: "L'image n'a pas été téléchargée",
          });
        }
      } catch (error) {
        return responseReturn(res, 500, {
          error: "Internal server error",
        });
      }
    });
  };

  // GET /api/category-get?page=1&parPage=5&searchValue=chaus
  get_category = async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const parPage = Math.min(Math.max(parseInt(req.query.parPage, 10) || 5, 1), 50);
    const searchValue = (req.query.searchValue || "").trim();

    // Recherche partielle, insensible à la casse ; les caractères spéciaux sont échappés.
    const filter = searchValue
      ? {
          name: {
            $regex: searchValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            $options: "i",
          },
        }
      : {};

    try {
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
      responseReturn(res, 200, { categorys, totalCategory });
    } catch (error) {
      responseReturn(res, 500, { error: "Internal server error" });
    }
  };
}

module.exports = new categoryController();
