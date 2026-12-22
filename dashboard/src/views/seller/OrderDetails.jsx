import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import ConfirmDialog from "../components/ConfirmDialog";
import StatusBadge from "../components/StatusBadge";
import { get_seller_order, update_order_status } from "../../store/Reducers/orderReducer";
import { formatMoney } from "../../utils/money";
import { NEXT_STEPS, SHOP_STATUS, formatDateTime, orderNumber } from "../../utils/orderStatus";

const Card = ({ title, children }) => (
  <section className="rounded-md bg-[#9e97e9] p-4 text-sm text-[#000]">
    <h2 className="mb-2 text-base font-bold">{title}</h2>
    {children}
  </section>
);

const Message = ({ children }) => (
  <div className="px-2 lg:px-7 pt-5">
    <div className="w-full p-6 bg-[#6a5fdf] rounded-md text-center text-[#d0d2d6]">{children}</div>
  </div>
);

// Détail de SA partie d'une commande payée, et avancement de la préparation.
const OrderDetails = () => {
  const { orderId } = useParams();
  const dispatch = useDispatch();
  const { order: loaded, orderError, orderErrorStatus, statusSaving } = useSelector(
    (state) => state.order
  );
  const order = loaded?._id === orderId ? loaded : null;
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingStep, setPendingStep] = useState(null);

  useEffect(() => {
    dispatch(get_seller_order(orderId));
  }, [dispatch, orderId, reloadKey]);

  const confirmStep = async () => {
    const step = pendingStep;
    try {
      const { message } = await dispatch(update_order_status({ id: orderId, status: step.status })).unwrap();
      toast.success(message);
    } catch (err) {
      toast.error(err?.error || "Une erreur inattendue est survenue");
      setReloadKey((k) => k + 1); // statut changé ailleurs (autre onglet) : on relit
    } finally {
      setPendingStep(null);
    }
  };

  if (!order && orderError) {
    return (
      <Message>
        <p className="mb-2">{orderErrorStatus === 404 ? "Cette commande est introuvable." : orderError}</p>
        {orderErrorStatus === 404 ? (
          <Link to="/seller/dashboard/orders" className="underline font-semibold">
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

  const steps = NEXT_STEPS[order.status] || [];
  const address = order.shippingAddress;

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <h1 className="text-[20px] font-bold">Commande #{orderNumber(order._id)}</h1>
        <Link to="/seller/dashboard/orders" className="underline font-semibold">
          Retour aux commandes
        </Link>
      </div>

      <div className="w-full p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
            Payée le {formatDateTime(order.paidAt)}
            {order.statusUpdatedAt && <span className="opacity-80"> · mise à jour le {formatDateTime(order.statusUpdatedAt)}</span>}
          </p>
          <StatusBadge statuses={SHOP_STATUS} status={order.status} />
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_18rem]">
          <Card title={`Articles (${order.itemCount})`}>
            <ul className="divide-y divide-[#6a5fdf]/40">
              {order.items.map((item) => (
                <li key={item.productId} className="flex items-center gap-3 py-2">
                  {item.image ? (
                    <img src={item.image} alt="" className="h-[50px] w-[50px] rounded object-cover" />
                  ) : (
                    <span className="h-[50px] w-[50px] rounded bg-white/40" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{item.name}</p>
                    <p>
                      {formatMoney(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold">{formatMoney(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 flex flex-col gap-1 border-t border-[#6a5fdf]/40 pt-3">
              <div className="flex justify-between">
                <dt>Sous-total</dt>
                <dd>{formatMoney(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Livraison</dt>
                <dd>{formatMoney(order.shippingFee)}</dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>Total payé par le client</dt>
                <dd>{formatMoney(order.total)}</dd>
              </div>
              {order.earning !== undefined && (
                <>
                  <div className="flex justify-between">
                    <dt>Commission de la plateforme</dt>
                    <dd>− {formatMoney(order.commission)}</dd>
                  </div>
                  <div className="flex justify-between text-base font-bold">
                    <dt>Votre gain</dt>
                    <dd>{formatMoney(order.earning)}</dd>
                  </div>
                </>
              )}
            </dl>
          </Card>

          <Card title="Livrer à">
            <address className="not-italic flex flex-col gap-1">
              <span className="font-semibold">{address.fullName}</span>
              <span>{address.address}</span>
              <span>
                {address.city}, {address.region}
              </span>
              <a href={`tel:${address.phone.replace(/[^\d+]/g, "")}`} className="underline">
                {address.phone}
              </a>
            </address>
          </Card>
        </div>

        <div className="border-t border-slate-500 pt-4">
          <h2 className="text-lg mb-2">Préparation</h2>
          {steps.length === 0 ? (
            <p>Commande livrée : il n'y a plus rien à faire.</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {steps.map((step, i) => (
                <button
                  key={step.status}
                  type="button"
                  disabled={statusSaving}
                  onClick={() => setPendingStep(step)}
                  className={`px-6 py-2 rounded-md disabled:opacity-50 ${
                    i === 0 ? "bg-green-600 text-white hover:bg-green-700" : "border border-[#d0d2d6] hover:bg-white/10"
                  }`}
                >
                  {step.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingStep)}
        title={pendingStep?.label || ""}
        message={`${pendingStep?.confirm || ""} Cette étape ne pourra pas être annulée.`}
        confirmLabel="Confirmer"
        tone="primary"
        loading={statusSaving}
        onConfirm={confirmStep}
        onCancel={() => setPendingStep(null)}
      />
    </div>
  );
};

export default OrderDetails;
