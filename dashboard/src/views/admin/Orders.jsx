import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaEye } from "react-icons/fa";
import Pagination from "../Pagination";
import OrderListToolbar from "../components/OrderListToolbar";
import StatusBadge from "../components/StatusBadge";
import { get_admin_orders } from "../../store/Reducers/orderReducer";
import { formatMoney } from "../../utils/money";
import { ORDER_STATUS, formatDateTime, orderNumber } from "../../utils/orderStatus";

const COLUMNS = ["N° commande", "Date", "Client", "Boutiques", "Montant", "Paiement", "Action"];

// Toutes les commandes de la plateforme, en lecture seule.
const Orders = () => {
  const dispatch = useDispatch();
  const { orders, totalOrder, listLoading, listError } = useSelector((state) => state.order);
  const [currentPage, setCurrentPage] = useState(1);
  const [parPage, setParPage] = useState(10);
  const [status, setStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    dispatch(get_admin_orders({ status, page: currentPage, parPage }));
  }, [dispatch, status, currentPage, parPage, reloadKey]);

  const messageRow = (content) => (
    <tr>
      <td colSpan={COLUMNS.length} className="py-6 px-4 text-center">
        {content}
      </td>
    </tr>
  );

  const renderRows = () => {
    if (listError && orders.length === 0) {
      return messageRow(
        <>
          <p className="mb-2">{listError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        </>
      );
    }
    if (listLoading && orders.length === 0) return messageRow("Chargement des commandes…");
    if (orders.length === 0) {
      return messageRow(status ? `Aucune commande « ${ORDER_STATUS[status].label} »` : "Aucune commande pour l'instant");
    }
    return orders.map((order) => (
      <tr key={order._id} className={listLoading ? "opacity-60" : ""}>
        <td className="py-2 px-4 font-medium whitespace-nowrap">#{orderNumber(order._id)}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{formatDateTime(order.createdAt)}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">
          {order.customer?.name || "Client supprimé"}
          {order.customer?.email && <span className="block text-xs opacity-80">{order.customer.email}</span>}
        </td>
        <td className="py-2 px-4 font-medium">{order.shops.map((shop) => shop.shopName).join(", ")}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">{formatMoney(order.total)}</td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">
          <StatusBadge statuses={ORDER_STATUS} status={order.status} />
        </td>
        <td className="py-2 px-4 font-medium whitespace-nowrap">
          <Link
            to={`/admin/dashboard/order/details/${order._id}`}
            aria-label={`Voir la commande n° ${orderNumber(order._id)}`}
            title="Voir la commande"
            className="inline-flex p-[6px] bg-green-500 rounded hover:shadow-lg hover:shadow-green-500/50"
          >
            <FaEye />
          </Link>
        </td>
      </tr>
    ));
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">Commandes</h1>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md">
        <OrderListToolbar
          parPage={parPage}
          setParPage={(value) => {
            setParPage(value);
            setCurrentPage(1);
          }}
          status={status}
          setStatus={(value) => {
            setStatus(value);
            setCurrentPage(1);
          }}
          statuses={ORDER_STATUS}
        />

        <div className="relative overflow-x-auto mt-5">
          <table className="w-full text-left text-sm text-[#d0d2d6]">
            <thead className="text-sm uppercase text-[#d0d2d6] border-b border-slate-700">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{renderRows()}</tbody>
          </table>
        </div>

        {totalOrder > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination
              pageNumber={currentPage}
              setpageNumber={setCurrentPage}
              totalItem={totalOrder}
              parPage={parPage}
              showItem={3}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
