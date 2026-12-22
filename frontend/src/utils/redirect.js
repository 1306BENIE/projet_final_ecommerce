// Page où revenir après la connexion (?redirect=/product/...). Seuls les
// chemins internes sont acceptés : « //site.com » ou « https://... » mènerait
// hors de la boutique (redirection ouverte, utile au hameçonnage).
export const safeRedirect = (value, fallback = "/") =>
  typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;

// Lien vers la connexion qui ramène ensuite à `path`.
export const loginPath = (path) => `/login?redirect=${encodeURIComponent(path)}`;
