import { CURRENCY, CURRENCY_DIGITS, MINOR_FACTOR } from "./money";
import { imageUrl } from "./images";

// Adresse publique de la boutique (balises canoniques, partage, données
// structurées). En production : VITE_SITE_URL=https://boutique.exemple.com
export const siteUrl = () => (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, "");

// Résumé d'un texte pour la balise description (≈ 155 caractères, coupé à un mot).
export const summarize = (text, max = 155) => {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}…`;
};

// Métadonnées d'une fiche produit : description, visuel de partage et données
// structurées schema.org (Product + fil d'Ariane), lues par les moteurs de
// recherche pour afficher prix, disponibilité et note dans les résultats.
export const productSeo = (product) => {
  const base = siteUrl();
  const path = `/product/${product.slug}`;
  const images = (product.images || []).map((image) => imageUrl(image.url, 1200));
  const crumbs = [
    { name: "Boutique", url: `${base}/shop` },
    ...(product.category ? [{ name: product.category.name, url: `${base}/shop?category=${product.category.slug}` }] : []),
    { name: product.name, url: `${base}${path}` },
  ];

  const offer = {
    "@type": "Offer",
    url: `${base}${path}`,
    priceCurrency: CURRENCY,
    price: (product.finalPrice / MINOR_FACTOR).toFixed(CURRENCY_DIGITS),
    availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    ...(product.shop?.name ? { seller: { "@type": "Organization", name: product.shop.name } } : {}),
  };

  return {
    path,
    type: "product",
    image: images[0],
    description: summarize(product.description) || `${product.name} : ${product.brand}`,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Product",
          name: product.name,
          image: images,
          description: summarize(product.description, 5000),
          sku: product._id,
          brand: { "@type": "Brand", name: product.brand },
          ...(product.category ? { category: product.category.name } : {}),
          offers: offer,
          ...(product.reviewCount > 0
            ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount } }
            : {}),
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, name: crumb.name, item: crumb.url })),
        },
      ],
    },
  };
};
