import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_orders, PER_PAGE } from "../../store/orderSlice";
import { formatMoney } from "../../utils/money";
import { formatDate, orderNumber, plural, shopStepLabel } from "../../utils/orders";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import OrderStatusBadge from "../../components/order/OrderStatusBadge";
import ProductImage from "../../components/product/ProductImage";
import Pagination from "../../components/ui/Pagination";
import { EmptyMessage, ErrorMessage } from "../../components/ui/StatusMessage";

const OrderRow = ({ order }) => (
  <li className="rounded-md border border-slate-200 bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="font-bold text-slate-800">Commande n° {orderNumber(order._id)}</h3>
        <p className="text-sm text-slate-500">
          {formatDate(order.createdAt)} · {plural(order.itemCount, "article")}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <OrderStatusBadge status={order.status} />
        <span className="text-lg font-bold text-slate-800">{formatMoney(order.total)}</span>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        {order.images.map((url) => (
          <ProductImage key={url} image={{ url }} alt="" width={120} className="h-14 w-14 rounded" />
        ))}
      </div>
      <Link
        to={`/account/orders/${order._id}`}
        className="rounded-md border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white"
      >
        Voir le détail<span className="sr-only"> de la commande n° {orderNumber(order._id)}</span>
      </Link>
    </div>
    {order.status === "paid" && (
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
        {order.shops.map((shop) => (
          <li key={shop.shopName}>
            {shop.shopName} : <span className="font-semibold">{shopStepLabel(shop.status)}</span>
          </li>
        ))}
      </ul>
    )}
  </li>
);

// Historique des commandes du client, de la plus récente à la plus ancienne.
const Orders = () => {
  useDocumentTitle("Mes commandes", { noindex: true });
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const page = Math.max(Number.parseInt(params.get("page"), 10) || 1, 1);
  const { orders, total, status, error } = useSelector((state) => state.order.list);

  useEffect(() => {
    dispatch(get_orders(page));
  }, [dispatch, page]);

  const changePage = (next) => {
    setParams(next > 1 ? { page: String(next) } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section aria-labelledby="titre-commandes">
      <h2 id="titre-commandes" className="mb-6 text-2xl font-bold text-slate-700">
        Mes commandes{status === "succeeded" && total > 0 ? ` (${total})` : ""}
      </h2>
      {status === "failed" && <ErrorMessage message={error} onRetry={() => dispatch(get_orders(page))} />}
      {status === "loading" && orders.length === 0 && (
        <div role="status" className="flex flex-col gap-4">
          <span className="sr-only">Chargement des commandes…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-md bg-slate-100" />
          ))}
        </div>
      )}
      {status === "succeeded" && orders.length === 0 && (
        <EmptyMessage>
          <p className="mb-4">Vous n&apos;avez encore passé aucune commande.</p>
          <Link to="/shop" className="font-semibold text-brand underline">
            Parcourir la boutique
          </Link>
        </EmptyMessage>
      )}
      {orders.length > 0 && (
        <>
          <ul className={`flex flex-col gap-4 ${status === "loading" ? "opacity-60" : ""}`}>
            {orders.map((order) => (
              <OrderRow key={order._id} order={order} />
            ))}
          </ul>
          <div className="mt-8">
            <Pagination page={page} total={total} perPage={PER_PAGE} onChange={changePage} />
          </div>
        </>
      )}
    </section>
  );
};

export default Orders;
