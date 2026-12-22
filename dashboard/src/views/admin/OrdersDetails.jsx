import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import StatusBadge from "../components/StatusBadge";
import { get_admin_order } from "../../store/Reducers/orderReducer";
import { formatMoney } from "../../utils/money";
import { CANCEL_REASON, ORDER_STATUS, SHOP_STATUS, formatDateTime, orderNumber } from "../../utils/orderStatus";

const Card = ({ title, children }) => (
  <section className="rounded-md bg-[#9e97e9] p-4 text-sm text-[#000]">
    <h2 className="mb-2 text-base font-bold">{title}</h2>
    <div className="flex flex-col gap-1">{children}</div>
  </section>
);

const Field = ({ label, children }) => (
  <p>
    <span className="font-semibold">{label} :</span> {children}
  </p>
);

const Message = ({ children }) => (
  <div className="px-2 lg:px-7 pt-5">
    <div className="w-full p-6 bg-[#6a5fdf] rounded-md text-center text-[#d0d2d6]">{children}</div>
  </div>
);

// Détail complet d'une commande, en lecture seule : client, paiement, boutiques.
const OrdersDetails = () => {
  const { orderId } = useParams();
  const dispatch = useDispatch();
  const { order: loaded, orderError, orderErrorStatus } = useSelector((state) => state.order);
  const order = loaded?._id === orderId ? loaded : null;
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    dispatch(get_admin_order(orderId));
  }, [dispatch, orderId, reloadKey]);

  if (!order && orderError) {
    return (
      <Message>
        <p className="mb-2">{orderErrorStatus === 404 ? "Cette commande est introuvable." : orderError}</p>
        {orderErrorStatus === 404 ? (
          <Link to="/admin/dashboard/orders" className="underline font-semibold">
            Retour aux commandes
          </Link>
        ) : (
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        )}
      </Message>
    );
  }
  if (!order) return <Message>Chargement de la commande…</Message>;

  const address = order.shippingAddress;

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <h1 className="text-[20px] font-bold">Commande #{orderNumber(order._id)}</h1>
        <Link to="/admin/dashboard/orders" className="underline font-semibold">
          Retour aux commandes
        </Link>
      </div>

      <div className="w-full p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>Passée le {formatDateTime(order.createdAt)}</p>
          <StatusBadge statuses={ORDER_STATUS} status={order.status} />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card title="Client">
            <Field label="Nom">{order.customer?.name || "Client supprimé"}</Field>
            {order.customer?.email && <Field label="Email">{order.customer.email}</Field>}
          </Card>
          <Card title="Livraison">
            <span className="font-semibold">{address.fullName}</span>
            <span>{address.address}</span>
            <span>
              {address.city}, {address.region}
            </span>
            <span>{address.phone}</span>
          </Card>
          <Card title="Paiement">
            <Field label="Montant">{formatMoney(order.total)}</Field>
            {order.status === "paid" && (
              <>
                <Field label="Payée le">{formatDateTime(order.payment.paidAt)}</Field>
                <Field label="Reçu par Stripe">{formatMoney(order.payment.amountReceived ?? 0)}</Field>
                {order.payment.paymentIntentId && (
                  <Field label="Référence Stripe">
                    <span className="break-all font-mono text-xs">{order.payment.paymentIntentId}</span>
                  </Field>
                )}
              </>
            )}
            {order.status === "pending_payment" && <Field label="Expire le">{formatDateTime(order.expiresAt)}</Field>}
            {order.status === "cancelled" && (
              <>
                <Field label="Annulée le">{formatDateTime(order.cancelledAt)}</Field>
                <Field label="Motif">{CANCEL_REASON[order.cancelReason] || "—"}</Field>
              </>
            )}
          </Card>
        </div>

        {order.shops.map((shop) => (
          <section key={shop.sellerId} className="rounded-md bg-[#9e97e9] p-4 text-[#000]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-base font-bold">{shop.shopName}</h2>
              {order.status === "paid" && <StatusBadge statuses={SHOP_STATUS} status={shop.status} />}
            </div>
            <ul className="divide-y divide-[#6a5fdf]/40 text-sm">
              {shop.items.map((item) => (
                <li key={item.productId} className="flex items-center gap-3 py-2">
                  {item.image ? (
                    <img src={item.image} alt="" className="h-[45px] w-[45px] rounded object-cover" />
                  ) : (
                    <span className="h-[45px] w-[45px] rounded bg-white/30" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <span>
                    {formatMoney(item.unitPrice)} × {item.quantity}
                  </span>
                  <span className="w-24 text-right font-semibold">{formatMoney(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-right text-sm">
              Livraison {formatMoney(shop.shippingFee)} · <span className="font-bold">Total {formatMoney(shop.total)}</span>
            </p>
          </section>
        ))}

        <p className="text-right text-lg">
          Total de la commande : <span className="font-bold">{formatMoney(order.total)}</span>
        </p>
      </div>
    </div>
  );
};

export default OrdersDetails;
