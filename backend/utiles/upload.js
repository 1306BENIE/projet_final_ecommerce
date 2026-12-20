const fs = require("fs/promises");
const formidable = require("formidable");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 Mo par image
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

// Supprime le fichier temporaire créé par formidable (sans échouer s'il n'existe plus).
const removeTempFile = (file) => (file?.filepath ? fs.unlink(file.filepath).catch(() => {}) : null);

// Supprime tous les fichiers temporaires d'un résultat de parseImageForm.
const removeTempFiles = (files) => Promise.all(Object.values(files || {}).flat().map(removeTempFile));

// Lit un formulaire multipart contenant des images.
// - maxFiles : nombre maximum d'images acceptées dans la requête ;
// - chaque image : JPEG, PNG, WebP ou GIF, 5 Mo maximum.
// Résout { fields, files } où files[nomDuChamp] est TOUJOURS un tableau
// (absent si aucun fichier). Les champs texte restent de simples chaînes : un
// champ répété garde sa dernière valeur (pas d'objets « a[b]=c » côté serveur).
// Rejette avec une erreur `status` 400 et supprime les fichiers temporaires.
const parseImageForm = (req, { maxFiles = 1 } = {}) =>
  new Promise((resolve, reject) => {
    const fields = {};
    const files = {};
    let fileCount = 0;
    let problem = null; // premier refus rencontré

    const form = formidable({
      // formidable 2 applique maxFileSize au TOTAL de la requête : la limite
      // par image est vérifiée plus bas, une fois les fichiers reçus.
      maxFileSize: maxFiles * MAX_IMAGE_SIZE,
      filter: ({ mimetype, originalFilename }) => {
        // Champ fichier laissé vide par le navigateur : ignoré.
        if (!originalFilename) return false;
        if (!IMAGE_TYPES.includes(mimetype)) {
          // Un fichier refusé doit produire une erreur explicite : l'ignorer en
          // silence ferait croire à l'utilisateur que son image a été enregistrée.
          problem ||= "Format d'image non accepté (JPEG, PNG, WebP ou GIF)";
          return false;
        }
        fileCount += 1;
        if (fileCount > maxFiles) {
          problem ||= maxFiles === 1 ? "Une seule image est acceptée" : `${maxFiles} images maximum`;
          return false;
        }
        return true;
      },
    });

    form.on("field", (name, value) => {
      fields[name] = value;
    });
    form.on("file", (name, file) => {
      (files[name] ||= []).push(file);
    });

    form.parse(req, (err) => {
      if (err) {
        removeTempFiles(files);
        return reject(
          badRequest(
            err.httpCode === 413 || /maxFileSize/i.test(err.message)
              ? "Image trop volumineuse (5 Mo maximum par image)"
              : "Formulaire invalide"
          )
        );
      }
      if (!problem && Object.values(files).flat().some((file) => file.size > MAX_IMAGE_SIZE)) {
        problem = "Image trop volumineuse (5 Mo maximum par image)";
      }
      if (problem) {
        removeTempFiles(files);
        return reject(badRequest(problem));
      }
      resolve({ fields, files });
    });
  });

// "Chaussures d'Été !" → "chaussures-d-ete"
const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

module.exports = {
  parseImageForm,
  removeTempFile,
  removeTempFiles,
  slugify,
  IMAGE_TYPES,
  MAX_IMAGE_SIZE,
};
