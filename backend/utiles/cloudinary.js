const cloudinary = require("cloudinary").v2;

// Configuré une seule fois, au premier require.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Envoie un fichier local vers Cloudinary. Renvoie l'URL HTTPS et l'identifiant.
// options : réglages Cloudinary supplémentaires (ex. transformation à l'envoi).
const uploadImage = async (filepath, folder, options = {}) => {
  const result = await cloudinary.uploader.upload(filepath, { ...options, folder });
  return { url: result.secure_url, publicId: result.public_id };
};

// Retrouve l'identifiant Cloudinary depuis une URL (images enregistrées avant
// l'ajout du champ imagePublicId).
// https://res.cloudinary.com/x/image/upload/v123/categorys/abc.jpg → "categorys/abc"
const publicIdFromUrl = (url) => {
  const match = /\/upload\/(?:v\d+\/)?(.+?)\.[a-z0-9]+$/i.exec(url || "");
  return match ? match[1] : null;
};

// Supprime une image sans faire échouer la requête : la donnée en base est la
// source de vérité, une image orpheline est un moindre mal qu'une erreur 500.
const destroyImage = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error(`Suppression Cloudinary impossible (${publicId}) :`, error.message);
  }
};

module.exports = { cloudinary, uploadImage, destroyImage, publicIdFromUrl };
