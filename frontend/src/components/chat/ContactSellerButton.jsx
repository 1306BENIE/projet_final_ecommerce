import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { FiMessageCircle } from "react-icons/fi";
import { start_conversation } from "../../store/chatSlice";
import useRequireLogin from "../../hooks/useRequireLogin";

// « Contacter le vendeur » (fiche produit) : ouvre la conversation avec la
// boutique, ou la retrouve si elle existe déjà. Connexion demandée d'abord.
const ContactSellerButton = ({ shop }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const requireLogin = useRequireLogin();
  const starting = useSelector((state) => state.chat.starting);

  const contact = async () => {
    if (!requireLogin("Connectez-vous pour écrire à la boutique")) return;
    try {
      const { conversation } = await dispatch(start_conversation(shop._id)).unwrap();
      navigate(`/account/messages/${conversation._id}`);
    } catch (rejection) {
      toast.error(rejection?.error || "Impossible de contacter la boutique, veuillez réessayer");
    }
  };

  return (
    <button
      type="button"
      onClick={contact}
      disabled={starting}
      className="inline-flex items-center gap-1 font-semibold text-brand hover:underline disabled:cursor-wait disabled:opacity-60"
    >
      <FiMessageCircle aria-hidden="true" />
      Contacter le vendeur<span className="sr-only"> {shop.name}</span>
    </button>
  );
};

export default ContactSellerButton;
