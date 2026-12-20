const { Schema, model } = require("mongoose");

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    image: {
      type: String,
      required: true,
    },
    // Identifiant Cloudinary de l'image : nécessaire pour la supprimer
    // quand la catégorie est modifiée ou supprimée.
    imagePublicId: {
      type: String,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

categorySchema.index({ name: "text" });

const Categorys = model("categorys", categorySchema);
module.exports = Categorys;
