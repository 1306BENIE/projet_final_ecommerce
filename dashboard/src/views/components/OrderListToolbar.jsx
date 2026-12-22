import React from "react";

const inputClass =
  "px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]";

// Barre des listes de commandes : nombre par page + filtre de statut.
// statuses : { valeur: { label } } ; "" = tous les statuts.
const OrderListToolbar = ({ parPage, setParPage, status, setStatus, statuses }) => (
  <div className="flex flex-wrap justify-between items-center gap-3">
    <select
      aria-label="Nombre de commandes par page"
      value={parPage}
      onChange={(e) => setParPage(parseInt(e.target.value, 10))}
      className={inputClass}
    >
      {[5, 10, 15, 20].map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
    <select aria-label="Filtrer par statut" value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
      <option value="">Tous les statuts</option>
      {Object.entries(statuses).map(([value, { label }]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  </div>
);

export default OrderListToolbar;
