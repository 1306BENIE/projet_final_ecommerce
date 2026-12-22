import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiShoppingCart } from "react-icons/fi";
import { toast } from "sonner";
import { add_to_cart, get_cart } from "../../store/cartSlice";
import useRequireLogin from "../../hooks/useRequireLogin";
import QuantityStepper from "../cart/QuantityStepper";
import WishlistButton from "./WishlistButton";

const QUANTITY_MAX = 99; // même limite que le serveur

// Bloc d'achat de la fiche produit : quantité, « Ajouter au panier », liste de souhaits.
const AddToCart = ({ product }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const requireLogin = useRequireLogin();
  const [quantity, setQuantity] = useState(1);
  const adding = useSelector((state) => Boolean(state.cart.pending[product._id]));
  const inCart = useSelector(
    (state) =>
      state.cart.cart?.shops.flatMap((group) => group.items).find((item) => item.product._id === product._id)?.quantity ?? 0
  );
  // Ce qu'on peut encore ajouter : stock (et limite de 99) moins ce qui est déjà au panier.
  const max = Math.max(0, Math.min(product.stock, QUANTITY_MAX) - inCart);
  const chosen = Math.min(quantity, max);

  const add = async () => {
    if (!requireLogin("Connectez-vous pour ajouter des produits au panier")) return;
    try {
      await dispatch(add_to_cart({ productId: product._id, quantity: chosen })).unwrap();
      toast.success(`${product.name} ajouté au panier`, {
        action: { label: "Voir le panier", onClick: () => navigate("/cart") },
      });
      setQuantity(1);
    } catch (error) {
      if (error?.sessionExpired) return;
      toast.error(error?.error || "Ajout impossible, veuillez réessayer");
      // Le stock a pu changer : on resynchronise le panier.
      dispatch(get_cart());
    }
  };

  if (product.stock < 1) {
    return (
      <div className="flex flex-wrap gap-3">
        <p className="w-full font-semibold text-red-600">Ce produit est en rupture de stock.</p>
        <WishlistButton product={product} variant="full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {inCart > 0 && (
        <p className="text-sm text-slate-600">
          Déjà {inCart} dans votre{" "}
          <Link to="/cart" className="font-semibold text-brand hover:underline">
            panier
          </Link>
          .
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {max > 0 ? (
          <>
            <QuantityStepper value={chosen} max={max} onChange={setQuantity} disabled={adding} label={product.name} />
            <button
              type="button"
              onClick={add}
              disabled={adding}
              className="flex items-center gap-2 rounded-md bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
            >
              <FiShoppingCart aria-hidden="true" />
              {adding ? "Ajout…" : "Ajouter au panier"}
            </button>
          </>
        ) : (
          <p className="font-semibold text-slate-600">Vous avez déjà tout le stock disponible dans votre panier.</p>
        )}
        <WishlistButton product={product} variant="full" />
      </div>
    </div>
  );
};

export default AddToCart;
