// Filtres du catalogue. L'URL est la source de vérité (/shop?category=sacs&sort=price-asc) :
// une recherche se partage, se met en favori et survit au bouton « retour ».

export const PER_PAGE = 12;

export const SORT_OPTIONS = [
  { value: "newest", label: "Nouveautés" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
  { value: "rating", label: "Mieux notés" },
];

export const RATING_OPTIONS = [4, 3, 2, 1];

const MAX_PRICE = 100_000_000; // même borne que le backend (PRODUCT_LIMITS.PRICE_MAX)

// Entier valide de l'URL, sinon undefined (une valeur bricolée est ignorée au
// lieu de provoquer une erreur 400 de l'API).
const readInt = (params, key, min, max) => {
  const raw = params.get(key);
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const value = Number(raw);
  return value >= min && value <= max ? value : undefined;
};

export const readCatalogParams = (params) => {
  const category = params.get("category") || "";
  let minPrice = readInt(params, "minPrice", 0, MAX_PRICE);
  let maxPrice = readInt(params, "maxPrice", 0, MAX_PRICE);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    minPrice = undefined;
    maxPrice = undefined;
  }
  const sort = params.get("sort");
  return {
    category: /^[a-z0-9-]{1,80}$/.test(category) ? category : "",
    q: (params.get("q") || "").trim().slice(0, 100),
    minPrice,
    maxPrice,
    rating: readInt(params, "rating", 1, 5),
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : "newest",
    page: readInt(params, "page", 1, 1000) ?? 1,
  };
};

// Paramètres envoyés à GET /api/home/products (axios ignore les undefined).
export const toApiParams = ({ category, q, minPrice, maxPrice, rating, sort, page }) => ({
  category: category || undefined,
  q: q || undefined,
  minPrice,
  maxPrice,
  rating,
  sort,
  page,
  parPage: PER_PAGE,
});

// Nouvelle chaîne de recherche à partir de l'actuelle : `changes` met à jour ou
// supprime (valeur vide) des clés. Changer un filtre ramène à la page 1.
export const withParams = (params, changes, { keepPage = false } = {}) => {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === null || value === "") next.delete(key);
    else next.set(key, String(value));
  }
  if (!keepPage) next.delete("page");
  return next;
};

export const hasActiveFilters = ({ category, q, minPrice, maxPrice, rating }) =>
  Boolean(category || q || minPrice !== undefined || maxPrice !== undefined || rating);
