import { useDispatch, useSelector } from "react-redux";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { toast } from "sonner";
import { add_to_wishlist, remove_from_wishlist } from "../../store/wishlistSlice";
import useRequireLogin from "../../hooks/useRequireLogin";

// Cœur « liste de souhaits ». variant="icon" : bouton rond posé sur une carte
// produit ; variant="full" : bouton avec texte (fiche produit).
const WishlistButton = ({ product, variant = "icon", className = "" }) => {
  const dispatch = useDispatch();
  const requireLogin = useRequireLogin();
  const saved = useSelector((state) => state.wishlist.productIds.includes(product._id));
  const pending = useSelector((state) => Boolean(state.wishlist.pending[product._id]));

  const toggle = async () => {
    if (!requireLogin("Connectez-vous pour enregistrer ce produit")) return;
    try {
      const result = await dispatch(saved ? remove_from_wishlist(product._id) : add_to_wishlist(product._id)).unwrap();
      toast.success(result.message);
    } catch (error) {
      if (!error?.sessionExpired) toast.error(error?.error || "Action impossible, veuillez réessayer");
    }
  };

  const Icon = saved ? FaHeart : FaRegHeart;
  const label = saved ? `Retirer ${product.name} de ma liste de souhaits` : `Ajouter ${product.name} à ma liste de souhaits`;

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={saved}
        className={`flex items-center justify-center gap-2 rounded-md border px-5 py-3 font-semibold disabled:cursor-wait ${
          saved ? "border-red-200 bg-red-50 text-red-600" : "border-slate-300 text-slate-700 hover:bg-slate-100"
        } ${className}`}
      >
        <Icon aria-hidden="true" />
        {saved ? "Dans ma liste" : "Ajouter à ma liste"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      aria-label={label}
      title={saved ? "Retirer de ma liste" : "Ajouter à ma liste"}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-110 disabled:cursor-wait ${
        saved ? "text-red-500" : "text-slate-600 hover:text-red-500"
      } ${className}`}
    >
      <Icon aria-hidden="true" />
    </button>
  );
};

export default WishlistButton;
