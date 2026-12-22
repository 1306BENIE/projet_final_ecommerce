import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { loginPath } from "../utils/redirect";

// Pour les actions réservées aux clients connectés (panier, liste de souhaits).
// Renvoie une fonction : true si le client est connecté ; sinon elle l'envoie
// vers la connexion (avec retour à la page actuelle) et renvoie false.
const useRequireLogin = () => {
  const userInfo = useSelector((state) => state.auth.userInfo);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  return (message = "Connectez-vous pour continuer") => {
    if (userInfo) return true;
    toast.info(message);
    navigate(loginPath(pathname + search));
    return false;
  };
};

export default useRequireLogin;
