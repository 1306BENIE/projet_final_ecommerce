import { useEffect } from "react";

const SITE = "Easy Shop";

// Titre de l'onglet : « Basket Running | Easy Shop ».
const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE;
  }, [title]);
};

export default useDocumentTitle;
