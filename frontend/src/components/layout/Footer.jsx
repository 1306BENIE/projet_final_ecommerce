import { Link } from "react-router-dom";
import { useSelector } from "react-redux";

const DASHBOARD_URL = import.meta.env.VITE_DASHBOARD_URL || "http://localhost:3000/register";
const YEAR = new Date().getFullYear();

const Footer = () => {
  const { categories } = useSelector((state) => state.home);

  return (
    <footer className="mt-16 bg-slate-100">
      <div className="page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-3">
          <img src="/images/logo.png" alt="Easy Shop" className="h-10 w-fit" />
          <p className="text-sm text-slate-600">
            Une place de marché qui réunit des boutiques locales : chaque vendeur est vérifié par notre équipe avant de
            publier ses produits.
          </p>
        </div>

        <nav aria-label="Liens utiles">
          <h2 className="mb-3 text-lg font-bold text-slate-700">Liens utiles</h2>
          <ul className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
            <li>
              <Link to="/" className="hover:text-brand">
                Accueil
              </Link>
            </li>
            <li>
              <Link to="/shop" className="hover:text-brand">
                Tous les produits
              </Link>
            </li>
            <li>
              <a href={DASHBOARD_URL} className="hover:text-brand">
                Devenir vendeur
              </a>
            </li>
          </ul>
        </nav>

        {categories.length > 0 && (
          <nav aria-label="Catégories">
            <h2 className="mb-3 text-lg font-bold text-slate-700">Catégories</h2>
            <ul className="grid grid-cols-2 gap-2 text-sm font-semibold text-slate-600">
              {categories.slice(0, 8).map((category) => (
                <li key={category._id}>
                  <Link to={`/shop?category=${category.slug}`} className="hover:text-brand">
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <p className="border-t border-slate-200 py-5 text-center text-sm text-slate-500">
        © {YEAR} Easy Shop. Tous droits réservés.
      </p>
    </footer>
  );
};

export default Footer;
