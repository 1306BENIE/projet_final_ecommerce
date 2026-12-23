import useSeo from "./useSeo";

// Titre de l'onglet (« Basket Running | Easy Shop ») et métadonnées de la page.
// options : voir useSeo (description, noindex, jsonLd...).
const useDocumentTitle = (title, options = {}) => useSeo({ title, ...options });

export default useDocumentTitle;
