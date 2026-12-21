// Valide req.query avec un schéma zod. En cas d'échec : 400 et premier message
// d'erreur. En cas de succès : la valeur nettoyée (nombres convertis, bornes
// appliquées, valeurs par défaut) est rangée dans req.validQuery — Express 5
// rend req.query en lecture seule.
const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query ?? {});
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues[0].message });
  }
  req.validQuery = result.data;
  next();
};

module.exports = validateQuery;
