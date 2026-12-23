import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { siteUrl } from "../utils/seo";

export const SITE = "Easy Shop";
export const DEFAULT_DESCRIPTION =
  "Boutique en ligne multi-vendeurs : des produits de boutiques locales, livrés chez vous.";


// Crée (au besoin) puis met à jour une balise du <head>.
const upsert = (selector, create, attributes) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = create();
    document.head.appendChild(element);
  }
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
};

const setMeta = (key, value, attribute = "name") => {
  const selector = `meta[${attribute}="${key}"]`;
  if (value === null || value === undefined || value === "") {
    document.head.querySelector(selector)?.remove();
    return;
  }
  upsert(selector, () => document.createElement("meta"), { [attribute]: key, content: value });
};

// Métadonnées d'une page pour les moteurs de recherche et le partage (réseaux
// sociaux, messageries) :
// - title : « Basket Running | Easy Shop » ;
// - description : résumé (sinon celui du site) ;
// - path : adresse canonique (sinon le chemin actuel, sans paramètres) ;
// - image : visuel de partage (URL absolue) ;
// - type : "website" ou "product" ;
// - noindex : page privée ou sans intérêt pour la recherche (panier, compte...) ;
// - jsonLd : données structurées schema.org (produit, fil d'Ariane...).
const useSeo = ({ title, description, path, image, type = "website", noindex = false, jsonLd } = {}) => {
  const { pathname } = useLocation();
  const jsonText = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE}` : SITE;
    const url = `${siteUrl()}${path ?? pathname}`;
    const text = description || DEFAULT_DESCRIPTION;

    document.title = fullTitle;
    setMeta("description", text);
    setMeta("robots", noindex ? "noindex, nofollow" : null);
    upsert('link[rel="canonical"]', () => document.createElement("link"), { rel: "canonical", href: url });

    setMeta("og:site_name", SITE, "property");
    setMeta("og:title", fullTitle, "property");
    setMeta("og:description", text, "property");
    setMeta("og:type", type, "property");
    setMeta("og:url", url, "property");
    setMeta("og:image", image || null, "property");
    setMeta("twitter:card", image ? "summary_large_image" : "summary");

    const scriptSelector = 'script[type="application/ld+json"][data-page]';
    if (jsonText) {
      const script = upsert(scriptSelector, () => document.createElement("script"), {
        type: "application/ld+json",
        "data-page": "",
      });
      // JSON dans une balise <script> : « </ » échappé pour ne pas la fermer.
      script.textContent = jsonText.replace(/</g, "\\u003c");
    } else {
      document.head.querySelector(scriptSelector)?.remove();
    }
  }, [title, description, path, pathname, image, type, noindex, jsonText]);

  // En quittant la page, ses données structurées ne doivent pas rester.
  useEffect(() => () => document.head.querySelector('script[type="application/ld+json"][data-page]')?.remove(), []);
};

export default useSeo;
