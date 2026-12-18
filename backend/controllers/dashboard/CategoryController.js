const formidable = require("formidable");
const responseReturn = require("../../utiles/response");
const cloudinary = require("cloudinary").v2;
const categoryModel = require("../../models/categoryModel");

class categoryController {
  add_category = async (req, res) => {
    const form = formidable();
    form.parse(req, async (err, fields, files) => {
      if (err) {
        responseReturn(res, 404, { error: "Quelque chose s'est mal passé" });
      }
      let { name } = fields;
      let { image } = files;
      name = name.trim();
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

  get_category = async (req, res) => {
    console.log("this is get category");
  };
}

module.exports = new categoryController();
