// Valide req.body avec un schéma zod. En cas d'échec : 400 et premier message
// d'erreur. En cas de succès : req.body est remplacé par la valeur nettoyée
// (trim, minuscules...), ce qui bloque aussi l'injection d'opérateurs MongoDB
// ({ "$ne": null } n'est pas une chaîne et sera refusé).
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues[0].message });
  }
  req.body = result.data;
  next();
};

module.exports = validate;
