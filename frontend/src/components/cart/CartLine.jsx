import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiTrash2 } from "react-icons/fi";
import { toast } from "sonner";
import { get_cart, remove_cart_item, update_cart_item } from "../../store/cartSlice";
import { formatMoney } from "../../utils/money";
import ProductImage from "../product/ProductImage";
import QuantityStepper from "./QuantityStepper";

const ISSUE_TEXT = {
  unavailable: "Ce produit n'est plus proposé par la boutique.",
  out_of_stock: "Rupture de stock.",
};

// Une ligne du panier. Les montants viennent du serveur (lineTotal).
const CartLine = ({ item }) => {
  const dispatch = useDispatch();
  const { product, quantity, lineTotal, maxQuantity, issue } = item;
  const pending = useSelector((state) => Boolean(state.cart.pending[product._id]));
  const blocked = issue === "unavailable" || issue === "out_of_stock";

  // Renvoie true si le serveur a accepté la modification.
  const run = async (action) => {
    try {
      await dispatch(action).unwrap();
      return true;
    } catch (error) {
      if (!error?.sessionExpired) {
        toast.error(error?.error || "Modification impossible, veuillez réessayer");
        dispatch(get_cart()); // stock ou disponibilité ont pu changer entre-temps
      }
      return false;
    }
  };

  const remove = async () => {
    if (await run(remove_cart_item(product._id))) toast.success(`${product.name} retiré du panier`);
  };

  return (
    <li className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 gap-4">
        <Link to={`/product/${product.slug}`} className="shrink-0">
          <ProductImage
            image={product.images[0]}
            alt=""
            width={160}
            className={`h-20 w-20 rounded border border-slate-200 ${blocked ? "opacity-50 grayscale" : ""}`}
          />
        </Link>
        <div className="min-w-0">
          <Link to={`/product/${product.slug}`} className="line-clamp-2 font-semibold text-slate-700 hover:text-brand">
            {product.name}
          </Link>
          <p className="text-sm text-slate-500">{product.brand}</p>
          <p className="text-sm text-slate-600">
            {formatMoney(product.finalPrice)}
            {product.discount > 0 && (
              <>
                {" "}
                <span className="sr-only">au lieu de</span>
                <del className="text-slate-400">{formatMoney(product.price)}</del>
              </>
            )}
          </p>
          {blocked && <p className="mt-1 text-sm font-semibold text-red-600">{ISSUE_TEXT[issue]}</p>}
          {issue === "insufficient_stock" && (
            <p className="mt-1 text-sm font-semibold text-amber-700">
              Plus que {maxQuantity} en stock : réduisez la quantité pour commander.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        {!blocked && (
          <QuantityStepper
            value={quantity}
            // Stock insuffisant : on peut seulement descendre.
            max={Math.max(maxQuantity, 1)}
            onChange={(next) => run(update_cart_item({ productId: product._id, quantity: next }))}
            disabled={pending}
            label={product.name}
          />
        )}
        {!blocked &&
          (issue === "insufficient_stock" ? (
            // Hors total tant que la quantité n'est pas corrigée.
            <p className="w-28 text-right font-bold text-slate-400 line-through">{formatMoney(lineTotal)}</p>
          ) : (
            <p className="w-28 text-right font-bold text-slate-800">{formatMoney(lineTotal)}</p>
          ))}
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          aria-label={`Retirer ${product.name} du panier`}
          title="Retirer du panier"
          className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        >
          <FiTrash2 aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};

export default CartLine;
