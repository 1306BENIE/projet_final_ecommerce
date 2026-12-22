import { NavLink, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { FiGrid, FiHeart, FiLock, FiLogOut, FiPackage, FiShoppingCart } from "react-icons/fi";
import PageBanner from "../../components/ui/PageBanner";
import useLogout from "../../hooks/useLogout";

const LINKS = [
  { to: "/account", label: "Tableau de bord", icon: FiGrid, end: true },
  { to: "/account/orders", label: "Mes commandes", icon: FiPackage },
  { to: "/account/wishlist", label: "Liste de souhaits", icon: FiHeart },
  { to: "/cart", label: "Mon panier", icon: FiShoppingCart },
  { to: "/account/password", label: "Mot de passe", icon: FiLock },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-md px-3 py-2 font-medium ${
    isActive ? "bg-brand-light text-brand-dark" : "text-slate-600 hover:bg-slate-100"
  }`;

// Espace client : menu à gauche (en haut sur mobile), page à droite.
const AccountLayout = () => {
  const userInfo = useSelector((state) => state.auth.userInfo);
  const logout = useLogout();

  return (
    <>
      <PageBanner title="Mon compte" crumbs={[{ label: "Mon compte" }]} />
      <div className="page mt-10 flex flex-col gap-8 md:flex-row">
        <aside className="md:w-64 md:shrink-0">
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <p className="truncate font-bold text-slate-800">{userInfo.name}</p>
            <p className="mb-4 truncate text-sm text-slate-500">{userInfo.email}</p>
            <nav aria-label="Mon compte">
              <ul className="flex flex-col gap-1">
                {LINKS.map(({ to, label, icon: Icon, end }) => (
                  <li key={to}>
                    <NavLink to={to} end={end} className={linkClass}>
                      <Icon aria-hidden="true" />
                      {label}
                    </NavLink>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-red-50 hover:text-red-600"
                  >
                    <FiLogOut aria-hidden="true" />
                    Se déconnecter
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
    </>
  );
};

export default AccountLayout;
