import { Link, NavLink, useLocation } from "react-router-dom";
import CategoryMenu from "./CategoryMenu";
import SearchBar from "./SearchBar";
import HeaderActions from "./HeaderActions";

const DASHBOARD_URL = import.meta.env.VITE_DASHBOARD_URL || "http://localhost:3000/register";

const navClass = ({ isActive }) =>
  `block px-2 py-2 text-sm font-bold uppercase ${isActive ? "text-brand" : "text-slate-600 hover:text-brand"}`;

const Header = () => {
  const { pathname, search } = useLocation();

  return (
    <header className="bg-white">
      <div className="bg-brand-light text-sm text-slate-700">
        <div className="page flex h-10 items-center justify-between gap-4">
          <p className="truncate">Des produits de boutiques locales, réunis en un seul endroit.</p>
          <a href={DASHBOARD_URL} className="shrink-0 font-semibold text-brand-dark hover:underline">
            Devenir vendeur
          </a>
        </div>
      </div>

      {/* Mobile : logo et icônes sur une ligne, navigation en dessous. */}
      <div className="page flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 sm:h-20 sm:flex-nowrap sm:py-0">
        <Link to="/" aria-label="Easy Shop, accueil">
          <img src="/images/logo.png" alt="" className="h-8 w-auto sm:h-10" />
        </Link>
        <nav aria-label="Navigation principale" className="order-last w-full sm:order-none sm:mr-auto sm:w-auto">
          <ul className="flex items-center gap-4 sm:gap-8">
            <li>
              <NavLink to="/" end className={navClass}>
                Accueil
              </NavLink>
            </li>
            <li>
              <NavLink to="/shop" className={navClass}>
                Boutique
              </NavLink>
            </li>
          </ul>
        </nav>
        <HeaderActions />
      </div>

      <div className="page grid gap-4 pb-4 md:grid-cols-[18rem_1fr]">
        <CategoryMenu />
        {/* Remonte la recherche quand l'URL du catalogue change (voir SearchBar). */}
        <SearchBar key={pathname === "/shop" ? search : "hors-catalogue"} />
      </div>
    </header>
  );
};

export default Header;
