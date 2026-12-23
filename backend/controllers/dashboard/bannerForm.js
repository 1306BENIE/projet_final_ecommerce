const { parseImageForm, removeTempFiles } = require("../../utiles/upload");

// Formulaire multipart d'une bannière : champs texte + une image facultative
// (champ « image »). Les champs sont validés par `schema` (zod) ; l'action
// reçoit les données nettoyées et le fichier, puis les fichiers temporaires
// sont toujours supprimés. Renvoie { status, body } d'erreur, ou le résultat.
const withBannerForm = async (req, schema, action) => {
  let form;
  try {
    form = await parseImageForm(req, { maxFiles: 1 });
  } catch (error) {
    return { error: { status: error.status || 400, body: { error: error.message } } };
  }
  try {
    const parsed = schema.safeParse(form.fields);
    if (!parsed.success) return { error: { status: 400, body: { error: parsed.error.issues[0].message } } };
    return { result: await action(parsed.data, form.files.image?.[0]) };
  } finally {
    await removeTempFiles(form.files);
  }
};

module.exports = { withBannerForm };
