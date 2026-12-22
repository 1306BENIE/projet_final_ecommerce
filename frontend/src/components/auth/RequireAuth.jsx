import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_me } from "../../store/authSlice";
import { loginPath } from "../../utils/redirect";
import { ErrorMessage } from "../ui/StatusMessage";

// Pages réservées aux clients connectés (panier, compte). Attend la
// vérification de la session avant de décider, pour ne pas renvoyer vers la
// connexion un client qui est bien connecté.
const RequireAuth = () => {
  const dispatch = useDispatch();
  const { pathname, search } = useLocation();
  const { userInfo, status, loggedOut } = useSelector((state) => state.auth);

  if (status === "idle" || status === "loading") {
    return (
      <div className="page mt-10" role="status">
        <span className="sr-only">Vérification de la session…</span>
        <div className="h-64 animate-pulse rounded-md bg-slate-100" />
      </div>
    );
  }
  if (status === "failed" && !userInfo) {
    return (
      <div className="page mt-10">
        <ErrorMessage message="Impossible de vérifier votre session." onRetry={() => dispatch(get_me())} />
      </div>
    );
  }
  // Déconnexion volontaire : retour à l'accueil. Sinon : connexion, puis retour ici.
  if (!userInfo) return <Navigate to={loggedOut ? "/" : loginPath(pathname + search)} replace />;
  return <Outlet />;
};

export default RequireAuth;
