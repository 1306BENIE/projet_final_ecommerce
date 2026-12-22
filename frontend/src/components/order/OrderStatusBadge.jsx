import { ORDER_STATUS } from "../../utils/orders";

// Statut de paiement d'une commande.
const OrderStatusBadge = ({ status }) => {
  const { label, tone } = ORDER_STATUS[status] ?? { label: status, tone: "bg-slate-100 text-slate-700" };
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>{label}</span>;
};

export default OrderStatusBadge;
