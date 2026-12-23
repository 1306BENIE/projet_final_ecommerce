import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Toaster } from "sonner";
import Header from "./Header";
import Footer from "./Footer";
import { get_categories } from "../../store/homeSlice";
import { get_me } from "../../store/authSlice";
import { get_cart } from "../../store/cartSlice";
import { get_wishlist } from "../../store/wishlistSlice";
import useChatSocket from "../../realtime/useChatSocket";

// Cadre commun à toutes les pages : en-tête, contenu, pied de page.
const Layout = () => {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const userId = useSelector((state) => state.auth.userInfo?._id);
  // Messages en temps réel (et compteur de non-lus) tant que le client est connecté.
  useChatSocket();

  // Catégories (en-tête, accueil, filtres) et session du client.
  useEffect(() => {
    dispatch(get_categories());
    dispatch(get_me());
  }, [dispatch]);

  // Client connecté (au démarrage ou après connexion) : compteurs du panier et
  // de la liste de souhaits dans l'en-tête, cœurs des cartes produit.
  useEffect(() => {
    if (!userId) return;
    dispatch(get_cart());
    dispatch(get_wishlist());
  }, [dispatch, userId]);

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
        {/* Page chargée à la demande : en-tête et pied de page restent affichés. */}
        <Suspense
          fallback={
            <div className="page py-20 text-center text-slate-500" role="status">
              Chargement…
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Toaster position="top-center" richColors closeButton />
    </div>
  );
};

export default Layout;
