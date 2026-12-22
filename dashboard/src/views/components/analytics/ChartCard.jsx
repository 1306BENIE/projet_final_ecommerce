import React, { useId, useState } from "react";
import { MdTableChart, MdShowChart, MdFileDownload } from "react-icons/md";
import { toCsv, downloadCsv } from "../../../utils/csv";

const toolButton =
  "inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#191919] border border-[#c2c2c2] hover:bg-[#f2f2f2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#257de0]";

// Tableau des valeurs : l'équivalent accessible (clavier, lecteur d'écran) du graphique.
export const DataTable = ({ columns, rows, caption }) => (
  <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
    <table className="w-full text-sm text-left text-[#191919]">
      <caption className="sr-only">{caption}</caption>
      <thead className="sticky top-0 bg-white border-b border-[#c2c2c2]">
        <tr>
          {columns.map((c) => (
            <th key={c.label} scope="col" className={`py-2 px-3 font-semibold ${c.numeric ? "text-right" : ""}`}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-[#e7e7e7]">
            {columns.map((c) => (
              <td key={c.label} className={`py-1.5 px-3 ${c.numeric ? "text-right tabular-nums" : ""}`}>
                {c.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// Carte d'un graphique : titre, bascule graphique / tableau, export CSV.
// table : { columns: [{ label, render, csv, numeric, csvOnly }], rows } ; filename sans extension.
// csvOnly : colonne exportée mais pas affichée (le tableau reste lisible).
const ChartCard = ({ title, subtitle, table, filename, empty, emptyText = "Aucune donnée sur la période.", actions, className = "", children }) => {
  const [showTable, setShowTable] = useState(false);
  const titleId = useId();
  const hasRows = table && table.rows.length > 0;

  const exportCsv = () => {
    const columns = table.columns.map((c) => ({ label: c.label, value: c.csv ?? c.render }));
    downloadCsv(`${filename}.csv`, toCsv(columns, table.rows));
  };

  return (
    <section aria-labelledby={titleId} className={`bg-white rounded-md p-4 shadow-sm min-w-0 flex flex-col ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h2 id={titleId} className="text-base font-semibold text-[#191919]">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-[#666666]">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {hasRows && (
            <>
              <button type="button" className={toolButton} aria-pressed={showTable} onClick={() => setShowTable((v) => !v)}>
                {showTable ? <MdShowChart aria-hidden="true" /> : <MdTableChart aria-hidden="true" />}
                {showTable ? "Graphique" : "Tableau"}
              </button>
              <button type="button" className={toolButton} onClick={exportCsv} aria-label={`Exporter « ${title} » en CSV`}>
                <MdFileDownload aria-hidden="true" />
                CSV
              </button>
            </>
          )}
        </div>
      </div>
      {empty ? (
        <p className="text-sm text-[#666666] py-8 text-center">{emptyText}</p>
      ) : showTable && hasRows ? (
        <DataTable columns={table.columns.filter((c) => !c.csvOnly)} rows={table.rows} caption={title} />
      ) : (
        children
      )}
    </section>
  );
};

export default ChartCard;
