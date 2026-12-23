// Données publiques peu changeantes (catégories, bannières...) : le navigateur
// les garde `seconds` secondes, puis les ressert le temps de les recharger en
// arrière-plan. Uniquement pour une réponse réussie : une erreur n'est jamais
// mise en cache.
const publicCache = (seconds) => (req, res, next) => {
  const json = res.json.bind(res);
  res.json = (body) => {
    res.set(
      "Cache-Control",
      res.statusCode < 400 ? `public, max-age=${seconds}, stale-while-revalidate=${seconds * 5}` : "no-store"
    );
    return json(body);
  };
  next();
};

module.exports = publicCache;
