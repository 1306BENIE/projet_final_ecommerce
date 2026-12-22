import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { MdInsights } from "react-icons/md";
import { get_analytics } from "../../store/Reducers/analyticsReducer";
import { get_admin_orders, get_seller_orders } from "../../store/Reducers/orderReducer";
import { formatMoney } from "../../utils/money";
import { ORDER_STATUS, SHOP_STATUS, orderNumber, formatDateTime } from "../../utils/orderStatus";
import { periodLabel, rangeLabel, formatNumber, formatMoneyCompact } from "../../utils/analytics";
import { csvMoney } from "../../utils/csv";
import PageLoader from "../components/PageLoader";
import StatusBadge from "../components/StatusBadge";
import StatTile from "../components/analytics/StatTile";
import ChartCard from "../components/analytics/ChartCard";
import { TrendChart } from "../components/analytics/charts";

// Accueil du dashboard : les 30 derniers jours en un coup d'œil, ce qui
// demande une action, et les dernières commandes. Le détail est sur « Analyse ».

const RECENT_ORDERS = 5;

const Task = ({ count, label, to, linkLabel }) => (
  <li className="flex items-center justify-between gap-3 py-2">
    <span>
      <strong className="tabular-nums">{formatNumber(count)}</strong> {label}
    </span>
    {count > 0 && to && (
      <Link to={to} className="text-sm font-semibold underline shrink-0">
        {linkLabel}
      </Link>
    )}
  </li>
);

const Overview = ({ scope }) => {
  const dispatch = useDispatch();
  const isPlatform = scope === "platform";
  const base = isPlatform ? "/admin/dashboard" : "/seller/dashboard";
  const { report: loaded, loading, error } = useSelector((state) => state.analytics.overview);
  const { orders, listLoading, listError } = useSelector((state) => state.order);
  const report = loaded?.scope === scope ? loaded : null;
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    dispatch(get_analytics({ view: "overview", scope })); // sans dates : les 30 derniers jours
    dispatch((isPlatform ? get_admin_orders : get_seller_orders)({ page: 1, parPage: RECENT_ORDERS }));
  }, [dispatch, scope, isPlatform, reloadKey]);

  const granularity = report?.range.granularity;
  const labels = useMemo(() => report?.series.current.map((p) => periodLabel(p.period, granularity, report.range.to.slice(0, 4))) ?? [], [report, granularity]);
  const previousLabels = useMemo(
    () => report?.series.previous.map((p) => periodLabel(p.period, granularity, report.range.to.slice(0, 4))) ?? [],
    [report, granularity]
  );

  if (!report) {
    if (error) {
      return (
        <div className="px-2 md:px-7 py-5">
          <div role="alert" className="bg-white rounded-md p-5 text-[#191919]">
            <p className="mb-2">{error}</p>
            <button type="button" className="underline font-semibold" onClick={() => setReloadKey((k) => k + 1)}>
              Réessayer
            </button>
          </div>
        </div>
      );
    }
    return <PageLoader />;
  }

  const { kpis } = report;
  const tiles = isPlatform
    ? [
        { label: "Chiffre d'affaires", kpi: kpis.revenue, format: formatMoney },
        { label: "Commandes payées", kpi: kpis.orders, format: formatNumber },
        { label: "Commission de la plateforme", kpi: kpis.commission, format: formatMoney },
        { label: "Clients acheteurs", kpi: kpis.customers, format: formatNumber },
      ]
    : [
        { label: "Ventes", kpi: kpis.revenue, format: formatMoney },
        { label: "Gains nets", kpi: kpis.net, format: formatMoney, hint: "Après commission" },
        { label: "Commandes payées", kpi: kpis.orders, format: formatNumber },
        { label: "Panier moyen", kpi: kpis.averageOrder, format: formatMoney },
      ];
  const toPrepare = report.statuses.find((s) => s.status === "pending")?.count ?? 0;
  const metricName = isPlatform ? "Chiffre d'affaires" : "Ventes";

  const trendTable = {
    rows: report.series.current.map((p, i) => ({ ...p, label: labels[i], previous: report.series.previous[i] })),
    columns: [
      { label: "Jour", render: (r) => r.label, csv: (r) => r.period },
      { label: metricName, numeric: true, render: (r) => formatMoney(r.revenue), csv: (r) => csvMoney(r.revenue) },
      { label: "Commandes", numeric: true, render: (r) => formatNumber(r.orders), csv: (r) => r.orders },
      {
        label: `${metricName} (période précédente)`,
        numeric: true,
        render: (r) => (r.previous ? formatMoney(r.previous.revenue) : "—"),
        csv: (r) => (r.previous ? csvMoney(r.previous.revenue) : ""),
      },
    ],
  };

  return (
    <div className="px-2 md:px-7 py-5 flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold">Tableau de bord</h1>
          <p className="text-sm">
            30 derniers jours · {rangeLabel(report.range)} {loading && <span role="status">· actualisation…</span>}
          </p>
        </div>
        <Link
          to={`${base}/analytics`}
          className="inline-flex items-center gap-2 rounded-md px-4 py-2 bg-[#191919] text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#257de0]"
        >
          <MdInsights aria-hidden="true" /> Analyse détaillée
        </Link>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {tiles.map((t) => (
          <StatTile key={t.label} label={t.label} value={t.format(t.kpi.current)} kpi={t.kpi} format={t.format} hint={t.hint} />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <ChartCard
          className="xl:col-span-2"
          title={`${metricName} par jour`}
          subtitle="En gris : les 30 jours précédents"
          table={trendTable}
          filename={`tableau-de-bord-${report.range.from}_${report.range.to}`}
        >
          <TrendChart
            labels={labels}
            current={report.series.current.map((p) => p.revenue)}
            previous={report.series.previous.map((p) => p.revenue)}
            previousLabels={previousLabels}
            format={formatMoney}
            formatAxis={formatMoneyCompact}
            name={metricName}
            height={280}
            summary={`${metricName} : ${formatMoney(kpis.revenue.current)} sur 30 jours, contre ${formatMoney(kpis.revenue.previous)} les 30 jours précédents.`}
          />
        </ChartCard>

        <section className="bg-white rounded-md p-4 shadow-sm text-[#191919]">
          <h2 className="text-base font-semibold mb-2">À traiter</h2>
          <ul className="text-sm divide-y divide-[#e7e7e7]">
            {isPlatform ? (
              <>
                <Task
                  count={report.payouts.pending.count}
                  label={`demande${report.payouts.pending.count > 1 ? "s" : ""} de retrait (${formatMoney(report.payouts.pending.amount)})`}
                  to={`${base}/payment-request`}
                  linkLabel="Traiter"
                />
                <Task count={report.platform.sellers.pending} label="vendeur(s) en attente de validation" to={`${base}/seller-request`} linkLabel="Valider" />
                <Task count={report.stock.outOfStock} label="produit(s) en rupture de stock" />
              </>
            ) : (
              <>
                <Task count={toPrepare} label="commande(s) à préparer (30 derniers jours)" to={`${base}/orders`} linkLabel="Voir" />
                <Task count={report.stock.outOfStock} label="produit(s) en rupture de stock" to={`${base}/products`} linkLabel="Gérer" />
                <Task count={report.stock.low} label={`produit(s) en stock faible (≤ ${report.stock.threshold})`} to={`${base}/products`} linkLabel="Gérer" />
                <Task count={report.payouts.pending.count} label="demande de retrait en attente" to={`${base}/payments`} linkLabel="Voir" />
              </>
            )}
          </ul>
        </section>
      </div>

      <section className="bg-white rounded-md p-4 shadow-sm text-[#191919]">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-base font-semibold">Commandes récentes</h2>
          <Link to={`${base}/orders`} className="text-sm font-semibold underline">
            Toutes les commandes
          </Link>
        </div>
        {listError ? (
          <p role="alert" className="text-sm text-[#b3261e]">
            {listError}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full text-sm text-left ${listLoading ? "opacity-60" : ""}`}>
              <thead className="border-b border-[#c2c2c2]">
                <tr>
                  <th scope="col" className="py-2 px-3 font-semibold">
                    Commande
                  </th>
                  <th scope="col" className="py-2 px-3 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="py-2 px-3 font-semibold">
                    Client
                  </th>
                  <th scope="col" className="py-2 px-3 font-semibold text-right">
                    Montant
                  </th>
                  <th scope="col" className="py-2 px-3 font-semibold">
                    Statut
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 && !listLoading ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#666666]">
                      Aucune commande pour le moment.
                    </td>
                  </tr>
                ) : (
                  orders.slice(0, RECENT_ORDERS).map((order) => (
                    <tr key={order._id} className="border-b border-[#e7e7e7]">
                      <td className="py-2 px-3 font-medium whitespace-nowrap">
                        <Link
                          className="underline"
                          to={isPlatform ? `${base}/order/details/${order._id}` : `${base}/orders/details/${order._id}`}
                        >
                          #{orderNumber(order._id)}
                        </Link>
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">{formatDateTime(isPlatform ? order.createdAt : order.paidAt)}</td>
                      <td className="py-2 px-3">{isPlatform ? order.customer?.name || "Client supprimé" : order.shippingAddress?.fullName}</td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">{formatMoney(order.total)}</td>
                      <td className="py-2 px-3">
                        <StatusBadge statuses={isPlatform ? ORDER_STATUS : SHOP_STATUS} status={order.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Overview;
