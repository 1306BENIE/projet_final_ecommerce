import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiArrowLeft, FiCheckCircle } from "react-icons/fi";
import { toast } from "sonner";
import { get_order } from "../../store/orderSlice";
import { get_cart } from "../../store/cartSlice";
import { formatMoney } from "../../utils/money";
import { CANCEL_REASON, formatDate, orderNumber } from "../../utils/orders";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import OrderStatusBadge from "../../components/order/OrderStatusBadge";
import ShopProgress from "../../components/order/ShopProgress";
import PendingOrderNotice from "../../components/order/PendingOrderNotice";
import ProductImage from "../../components/product/ProductImage";
import { ErrorMessage } from "../../components/ui/StatusMessage";

// Au retour de Stripe, la confirmation peut prendre quelques secondes :
// la commande est relue jusqu'à 5 fois, toutes les 2 secondes.
const POLL_DELAY_MS = 2000;
const POLL_MAX = 5;

const ShopBlock = ({ shop, paid }) => (
  <section aria-label={`Boutique ${shop.shopName}`} className="rounded-md border border-slate-200 bg-white px-5">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-3">
      <h3 className="font-bold text-slate-700">{shop.shopName}</h3>
      {paid && <ShopProgress status={shop.status} />}
    </div>
    <ul className="divide-y divide-slate-100">
      {shop.items.map((item) => (
        <li key={item.productId} className="flex items-center gap-4 py-3">
          <ProductImage image={{ url: item.image }} alt="" width={120} className="h-16 w-16 shrink-0 rounded" />
          <div className="min-w-0 flex-1">
            <Link to={`/product/${item.slug}`} className="font-semibold text-slate-700 hover:text-brand">
              {item.name}
            </Link>
            <p className="text-sm text-slate-500">
              {formatMoney(item.unitPrice)} × {item.quantity}
            </p>
          </div>
          <span className="font-semibold text-slate-800">{formatMoney(item.lineTotal)}</span>
        </li>
      ))}
    </ul>
    <p className="flex justify-between border-t border-slate-100 py-3 text-sm text-slate-600">
      <span>Livraison</span>
      <span>{shop.shippingFee > 0 ? formatMoney(shop.shippingFee) : "Offerte"}</span>
    </p>
  </section>
);

// Détail d'une commande du client. Retour de Stripe : ?paiement=ok ou ?paiement=annule.
const OrderDetails = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const paymentResult = params.get("paiement");
  const { order: loaded, status, error, errorStatus } = useSelector((state) => state.order.current);
  const order = loaded?._id === id ? loaded : null;
  // Relectures déjà faites pour CETTE commande (repart de 0 si on change de commande).
  const [pollState, setPollState] = useState({ id, count: 0 });
  const polls = pollState.id === id ? pollState.count : 0;
  const celebrated = useRef(false);
  useDocumentTitle(`Commande n° ${orderNumber(id)}`, { noindex: true });

  useEffect(() => {
    dispatch(get_order(id));
  }, [dispatch, id]);

  // Paiement validé sur Stripe mais pas encore confirmé : on relit la commande.
  const waiting = paymentResult === "ok" && order?.status === "pending_payment" && status !== "loading";
  useEffect(() => {
    if (!waiting || polls >= POLL_MAX) return undefined;
    const timer = setTimeout(() => {
      setPollState({ id, count: polls + 1 });
      dispatch(get_order(id));
    }, POLL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [waiting, polls, dispatch, id]);

  // Paiement confirmé : message, panier rafraîchi (articles achetés retirés), URL nettoyée.
  useEffect(() => {
    if (paymentResult !== "ok" || order?.status !== "paid" || celebrated.current) return;
    celebrated.current = true;
    toast.success("Paiement confirmé, merci pour votre commande !");
    dispatch(get_cart());
    setParams({}, { replace: true });
  }, [paymentResult, order?.status, dispatch, setParams]);

  if (!order) {
    if (status === "failed") {
      return (
        <ErrorMessage
          message={errorStatus === 404 ? "Cette commande est introuvable." : error}
          onRetry={errorStatus === 404 ? undefined : () => dispatch(get_order(id))}
        />
      );
    }
    return (
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">Chargement de la commande…</span>
        <div className="h-24 animate-pulse rounded-md bg-slate-100" />
        <div className="h-64 animate-pulse rounded-md bg-slate-100" />
      </div>
    );
  }

  const paid = order.status === "paid";
  const stillWaiting = paymentResult === "ok" && order.status === "pending_payment";

  return (
    <article aria-labelledby="titre-commande" className="flex flex-col gap-6">
      <Link to="/account/orders" className="flex items-center gap-2 self-start text-sm font-semibold text-brand hover:underline">
        <FiArrowLeft aria-hidden="true" />
        Mes commandes
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titre-commande" className="text-2xl font-bold text-slate-700">
            Commande n° {orderNumber(order._id)}
          </h2>
          <p className="text-sm text-slate-500">Passée le {formatDate(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      {stillWaiting && (
        <p role="status" className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
          {polls < POLL_MAX
            ? "Confirmation du paiement en cours…"
            : "Le paiement n'est pas encore confirmé. Si vous avez payé, actualisez la page dans un instant."}
        </p>
      )}
      {paymentResult === "annule" && order.status === "pending_payment" && (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
          Paiement interrompu : vous pouvez le reprendre ou annuler la commande.
        </p>
      )}
      {order.status === "pending_payment" && (
        <PendingOrderNotice order={order} onSettled={() => dispatch(get_order(id))} />
      )}
      {paid && (
        <p className="flex items-center gap-2 rounded-md border border-brand/30 bg-brand-light px-4 py-3 text-brand-dark">
          <FiCheckCircle aria-hidden="true" />
          Payée le {formatDate(order.paidAt)}. Chaque boutique prépare et expédie sa partie.
        </p>
      )}
      {order.status === "cancelled" && (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
          {CANCEL_REASON[order.cancelReason] ?? "Commande annulée."}
          {order.cancelledAt && ` (${formatDate(order.cancelledAt)})`}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-4">
          {order.shops.map((shop) => (
            <ShopBlock key={shop.sellerId} shop={shop} paid={paid} />
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <section aria-labelledby="titre-total" className="rounded-md border border-slate-200 bg-white p-5">
            <h3 id="titre-total" className="mb-3 font-bold text-slate-700">
              Montant
            </h3>
            <dl className="flex flex-col gap-2 text-slate-600">
              <div className="flex justify-between">
                <dt>Articles</dt>
                <dd>{formatMoney(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Livraison</dt>
                <dd>{order.shippingFee > 0 ? formatMoney(order.shippingFee) : "Offerte"}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-lg">
                <dt className="font-bold text-slate-800">Total</dt>
                <dd className="font-bold text-brand">{formatMoney(order.total)}</dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="titre-livraison" className="rounded-md border border-slate-200 bg-white p-5">
            <h3 id="titre-livraison" className="mb-3 font-bold text-slate-700">
              Livraison
            </h3>
            <address className="not-italic text-slate-600">
              <span className="block font-semibold text-slate-800">{order.shippingAddress.fullName}</span>
              <span className="block">{order.shippingAddress.address}</span>
              <span className="block">
                {order.shippingAddress.city}, {order.shippingAddress.region}
              </span>
              <span className="block">{order.shippingAddress.phone}</span>
            </address>
          </section>
        </div>
      </div>
    </article>
  );
};

export default OrderDetails;
