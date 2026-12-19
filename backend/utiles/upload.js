const fs = require("fs/promises");
const formidable = require("formidable");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 Mo
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Lit un formulaire multipart contenant des images (5 Mo max, types image uniquement).
// Résout { fields, files } ; rejette avec une erreur `status` 400 si le fichier est refusé.
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

const parseImageForm = (req) =>
  new Promise((resolve, reject) => {
    // Un fichier refusé doit produire une erreur explicite : l'ignorer en
    // silence ferait croire à l'utilisateur que son image a été enregistrée.
    let rejectedFile = false;
    const form = formidable({
      maxFileSize: MAX_IMAGE_SIZE,
      filter: ({ mimetype, originalFilename }) => {
        const accepted = IMAGE_TYPES.includes(mimetype);
        if (!accepted && originalFilename) rejectedFile = true;
        return accepted;
      },
    });
    form.parse(req, (err, fields, files) => {
      if (err) {
        return reject(
          badRequest(
            err.httpCode === 413 || /maxFileSize/i.test(err.message)
              ? "Image trop volumineuse (5 Mo maximum)"
              : "Formulaire invalide"
          )
        );
      }
      if (rejectedFile) {
        Object.values(files).forEach(removeTempFile);
        return reject(badRequest("Format d'image non accepté (JPEG, PNG, WebP ou GIF)"));
      }
      resolve({ fields, files });
    });
  });

// Supprime le fichier temporaire créé par formidable (sans échouer s'il n'existe plus).
const removeTempFile = (file) => (file?.filepath ? fs.unlink(file.filepath).catch(() => {}) : null);

// "Chaussures d'Été !" → "chaussures-d-ete"
const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

module.exports = { parseImageForm, removeTempFile, slugify, IMAGE_TYPES };
