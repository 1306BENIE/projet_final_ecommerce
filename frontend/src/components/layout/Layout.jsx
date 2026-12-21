import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import Header from "./Header";
import Footer from "./Footer";
import { get_categories } from "../../store/homeSlice";

// Cadre commun à toutes les pages : en-tête, contenu, pied de page.
const Layout = () => {
  const dispatch = useDispatch();
  const { pathname } = useLocation();

  // Catégories : utilisées par l'en-tête, l'accueil et les filtres.
  useEffect(() => {
    dispatch(get_categories());
  }, [dispatch]);

  // Nouvelle page → retour en haut (les changements de filtres ne bougent pas la page).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
      >
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
