import React from "react";

// Pastille de statut. statuses : ORDER_STATUS ou SHOP_STATUS (utils/orderStatus.js).
const StatusBadge = ({ statuses, status }) => (
  <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${statuses[status]?.badge || "bg-slate-300"}`}>
    {statuses[status]?.label || status}
  </span>
);

export default StatusBadge;
