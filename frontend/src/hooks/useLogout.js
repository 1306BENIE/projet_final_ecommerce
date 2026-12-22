import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { logout } from "../store/authSlice";

// Déconnexion : le serveur efface le cookie httpOnly (JavaScript ne peut pas
// le faire). Sur une page protégée, RequireAuth renvoie ensuite vers l'accueil.
const useLogout = () => {
  const dispatch = useDispatch();
  return async () => {
    try {
      await dispatch(logout()).unwrap();
      toast.success("Vous êtes déconnecté");
    } catch (error) {
      toast.error(error?.error || "Déconnexion impossible, veuillez réessayer");
    }
  };
};

export default useLogout;
