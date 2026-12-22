import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiClock } from "react-icons/fi";
import { toast } from "sonner";
import { cancel_order } from "../../store/orderSlice";
import { formatMoney } from "../../utils/money";
import { formatTime, isSafeCheckoutUrl, orderNumber } from "../../utils/orders";

// Commande en attente de paiement : reprendre le paiement sur Stripe, ou
// l'annuler (le stock réservé est alors rendu). onSettled : après l'annulation.
const PendingOrderNotice = ({ order, showLink = false, onSettled }) => {
  const dispatch = useDispatch();
  const cancelling = useSelector((state) => state.order.cancelling);

  const cancel = async () => {
    if (!window.confirm("Annuler cette commande ? Les articles restent dans votre panier.")) return;
    try {
      await dispatch(cancel_order(order._id)).unwrap();
      toast.success("Commande annulée");
    } catch (error) {
      if (!error?.sessionExpired) toast.error(error?.error || "Annulation impossible, veuillez réessayer");
    }
    onSettled?.();
  };

  return (
    <div role="status" className="rounded-md border border-amber-300 bg-amber-50 p-5 text-amber-900">
      <p className="flex items-center gap-2 font-bold">
        <FiClock aria-hidden="true" />
        Commande n° {orderNumber(order._id)} en attente de paiement
      </p>
      <p className="mt-1 text-sm">
        Total {formatMoney(order.total)}. Les articles vous sont réservés jusqu&apos;à {formatTime(order.expiresAt)} ;
        sans paiement, la commande sera annulée automatiquement.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {isSafeCheckoutUrl(order.checkoutUrl) && (
          <a href={order.checkoutUrl} className="rounded-md bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark">
            Payer maintenant
          </a>
        )}
        <button
          type="button"
          onClick={cancel}
          disabled={cancelling}
          className="rounded-md border border-amber-400 px-4 py-2 font-semibold hover:bg-amber-100 disabled:opacity-60"
        >
          {cancelling ? "Annulation…" : "Annuler la commande"}
        </button>
        {showLink && (
          <Link to={`/account/orders/${order._id}`} className="text-sm font-semibold underline">
            Voir la commande
          </Link>
        )}
      </div>
    </div>
  );
};

export default PendingOrderNotice;
