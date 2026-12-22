import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { get_analytics } from "../../store/Reducers/analyticsReducer";
import { formatMoney } from "../../utils/money";
import { SHOP_STATUS } from "../../utils/orderStatus";
import { csvMoney, csvDecimal } from "../../utils/csv";
import {
  DEFAULT_TIMEZONE,
  PRESETS,
  GRANULARITIES,
  WEEKDAYS,
  presetRange,
  periodLabel,
  rangeLabel,
  dayLabel,
  formatNumber,
  formatPercent,
  formatMoneyCompact,
  formatNumberCompact,
  formatDuration,
  share,
} from "../../utils/analytics";
import PageLoader from "../components/PageLoader";
import StatTile from "../components/analytics/StatTile";
import ChartCard from "../components/analytics/ChartCard";
import { TrendChart, BarChart, HistogramChart, HeatmapChart, SegmentedBar } from "../components/analytics/charts";

// Page « Analyse » : toute la plateforme (admin) ou la boutique du vendeur.
// Les chiffres sont calculés par le serveur ; la page les met en forme.

const MAX_DAYS = 731;

const segment = (active) =>
  `px-3 py-1.5 text-sm font-medium rounded-md border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#257de0] ${
    active ? "bg-[#191919] text-white border-[#191919]" : "bg-white text-[#191919] border-[#c2c2c2] hover:bg-[#f2f2f2]"
  }`;

const input =
  "px-2 py-1.5 text-sm rounded-md border border-[#c2c2c2] bg-white text-[#191919] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#257de0]";

const METRICS = {
  platform: [
    { key: "revenue", label: "Chiffre d'affaires", money: true },
    { key: "orders", label: "Commandes" },
    { key: "averageOrder", label: "Panier moyen", money: true },
    { key: "commission", label: "Commission", money: true },
  ],
  shop: [
    { key: "revenue", label: "Ventes", money: true },
    { key: "net", label: "Gains nets", money: true },
    { key: "orders", label: "Commandes" },
    { key: "averageOrder", label: "Panier moyen", money: true },
  ],
};

// « 1 commande », « 3 commandes » ; un mot finissant par s ne change pas (« 2 avis »).
const plural = (n, word) => `${formatNumber(n)} ${word}${n > 1 && !word.endsWith("s") ? "s" : ""}`;
const integerAxis = (v) => formatNumberCompact(Math.round(v));
const binLabel = (b) => `${formatMoneyCompact(b.min)} – ${formatMoneyCompact(b.max)}`;

// Créneau le plus actif de la carte de chaleur, pour le résumé.
const busiestSlot = (matrix) => {
  let best = { day: 0, hour: 0, count: 0 };
  matrix.forEach((hours, day) =>
    hours.forEach((count, hour) => {
      if (count > best.count) best = { day, hour, count };
    })
  );
  return best;
};

const daysBetween = (from, to) => Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000) + 1;

// ------------------------------------------------------------------ filtres
const Filters = ({ filters, onChange, timezone, disabled }) => {
  const [custom, setCustom] = useState({ from: filters.from, to: filters.to });
  const [error, setError] = useState("");

  useEffect(() => setCustom({ from: filters.from, to: filters.to }), [filters.from, filters.to]);

  const applyCustom = (event) => {
    event.preventDefault();
    if (!custom.from || !custom.to) return setError("Choisissez une date de début et une date de fin.");
    if (custom.from > custom.to) return setError("La date de début doit précéder la date de fin.");
    if (daysBetween(custom.from, custom.to) > MAX_DAYS) return setError("Deux ans maximum.");
    setError("");
    onChange({ ...filters, preset: "custom", from: custom.from, to: custom.to });
  };

  return (
    <div className="bg-white rounded-md p-3 shadow-sm flex flex-wrap items-end gap-x-6 gap-y-3">
      <div role="group" aria-label="Période" className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={disabled}
            aria-pressed={filters.preset === preset.id}
            className={segment(filters.preset === preset.id)}
            onClick={() => onChange({ ...filters, preset: preset.id, ...presetRange(preset, timezone) })}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <form onSubmit={applyCustom} className="flex flex-wrap items-end gap-2" aria-label="Période personnalisée">
        <label className="flex flex-col text-xs text-[#666666]">
          Du
          <input
            type="date"
            className={input}
            value={custom.from}
            max={custom.to || undefined}
            onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))}
          />
        </label>
        <label className="flex flex-col text-xs text-[#666666]">
          Au
          <input
            type="date"
            className={input}
            value={custom.to}
            min={custom.from || undefined}
            onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
          />
        </label>
        <button type="submit" disabled={disabled} className={segment(filters.preset === "custom")}>
          Appliquer
        </button>
      </form>
      <label className="flex flex-col text-xs text-[#666666]">
        Regroupement
        <select
          className={input}
          value={filters.granularity}
          disabled={disabled}
          onChange={(e) => onChange({ ...filters, granularity: e.target.value })}
        >
          {GRANULARITIES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="w-full text-sm font-semibold text-[#b3261e]">
          {error}
        </p>
      )}
    </div>
  );
};

// ------------------------------------------------------------- petits blocs
const Figure = ({ label, value, hint }) => (
  <div>
    <p className="text-sm text-[#666666]">{label}</p>
    <p className="text-xl font-semibold text-[#191919]">{value}</p>
    {hint && <p className="text-xs text-[#666666]">{hint}</p>}
  </div>
);

const Panel = ({ title, children, className = "" }) => (
  <section className={`bg-white rounded-md p-4 shadow-sm min-w-0 text-[#191919] ${className}`}>
    <h2 className="text-base font-semibold mb-3">{title}</h2>
    {children}
  </section>
);

// -------------------------------------------------------------------- page
const AnalyticsPage = ({ scope }) => {
  const dispatch = useDispatch();
  const { report: loaded, loading, error } = useSelector((state) => state.analytics.analysis);
  const report = loaded?.scope === scope ? loaded : null;
  const isPlatform = scope === "platform";
  const timezone = report?.timezone || DEFAULT_TIMEZONE;

  const [filters, setFilters] = useState(() => ({ preset: "30d", granularity: "", ...presetRange(PRESETS[1], DEFAULT_TIMEZONE) }));
  const [metricKey, setMetricKey] = useState("revenue");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    dispatch(get_analytics({ view: "analysis", scope, from: filters.from, to: filters.to, granularity: filters.granularity }));
  }, [dispatch, scope, filters, reloadKey]);

  const granularity = report?.range.granularity;
  const labels = useMemo(() => report?.series.current.map((p) => periodLabel(p.period, granularity)) ?? [], [report, granularity]);
  const previousLabels = useMemo(
    () => report?.series.previous.map((p) => periodLabel(p.period, granularity)) ?? [],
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

  const { kpis, range, previousRange } = report;
  const file = (name) => `analyse-${isPlatform ? "plateforme" : "boutique"}-${range.from}_${range.to}-${name}`;
  const noSales = kpis.orders.current === 0;
  const metrics = METRICS[scope];
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0];
  const metricFormat = metric.money ? formatMoney : formatNumber;
  const metricAxis = metric.money ? formatMoneyCompact : integerAxis;
  const salesWord = isPlatform ? "Chiffre d'affaires" : "Ventes";
  const slot = busiestSlot(report.heatmap);
  const previousText = `${dayLabel(previousRange.from)} – ${dayLabel(previousRange.to)}`;

  // --- Tableaux (vue accessible + export CSV) ---
  const trendTable = {
    rows: report.series.current.map((p, i) => ({
      ...p,
      label: labels[i],
      previous: report.series.previous[i],
      previousLabel: previousLabels[i],
    })),
    columns: [
      { label: "Période", render: (r) => r.label, csv: (r) => r.period },
      { label: metric.label, numeric: true, render: (r) => metricFormat(r[metric.key]), csv: (r) => (metric.money ? csvMoney(r[metric.key]) : r[metric.key]) },
      { label: "Période précédente", render: (r) => r.previousLabel ?? "—", csv: (r) => r.previous?.period ?? "" },
      {
        label: `${metric.label} (précédente)`,
        numeric: true,
        render: (r) => (r.previous ? metricFormat(r.previous[metric.key]) : "—"),
        csv: (r) => (r.previous ? (metric.money ? csvMoney(r.previous[metric.key]) : r.previous[metric.key]) : ""),
      },
      ...metrics
        .filter((m) => m.key !== metric.key)
        .map((m) => ({ label: m.label, csvOnly: true, render: (r) => r[m.key], csv: (r) => (m.money ? csvMoney(r[m.key]) : r[m.key]) })),
      { label: "Articles vendus", csvOnly: true, render: (r) => r.units, csv: (r) => r.units },
    ],
  };

  const categoryTotal = report.categories.reduce((s, c) => s + c.revenue, 0);
  const categoriesTable = {
    rows: report.categories,
    columns: [
      { label: "Catégorie", render: (r) => r.name },
      { label: "Ventes d'articles", numeric: true, render: (r) => formatMoney(r.revenue), csv: (r) => csvMoney(r.revenue) },
      { label: "Articles vendus", numeric: true, render: (r) => formatNumber(r.units), csv: (r) => r.units },
      { label: "Part", numeric: true, render: (r) => formatPercent(share(r.revenue, categoryTotal)), csv: (r) => csvDecimal(share(r.revenue, categoryTotal)) },
    ],
  };

  const productsTable = {
    rows: report.topProducts,
    columns: [
      { label: "Produit", render: (r) => r.name },
      { label: "Ventes d'articles", numeric: true, render: (r) => formatMoney(r.revenue), csv: (r) => csvMoney(r.revenue) },
      { label: "Articles vendus", numeric: true, render: (r) => formatNumber(r.units), csv: (r) => r.units },
    ],
  };

  const sellersTable = isPlatform && {
    rows: report.topSellers,
    columns: [
      {
        label: "Boutique",
        render: (r) => (
          <Link className="underline" to={`/admin/dashboard/seller/details/${r.id}`}>
            {r.shopName}
          </Link>
        ),
        csv: (r) => r.shopName,
      },
      { label: "Ventes", numeric: true, render: (r) => formatMoney(r.revenue), csv: (r) => csvMoney(r.revenue) },
      { label: "Commandes", numeric: true, render: (r) => formatNumber(r.orders), csv: (r) => r.orders },
      { label: "Commission", numeric: true, render: (r) => formatMoney(r.commission), csv: (r) => csvMoney(r.commission) },
    ],
  };

  const regionsTable = {
    rows: report.regions,
    columns: [
      { label: "Région de livraison", render: (r) => r.region },
      { label: salesWord, numeric: true, render: (r) => formatMoney(r.revenue), csv: (r) => csvMoney(r.revenue) },
      { label: "Commandes", numeric: true, render: (r) => formatNumber(r.orders), csv: (r) => r.orders },
    ],
  };

  const heatmapTable = {
    rows: report.heatmap.map((hours, d) => ({ day: WEEKDAYS[d], hours })),
    columns: [
      { label: "Jour", render: (r) => r.day },
      ...Array.from({ length: 24 }, (_, h) => ({ label: `${h} h`, numeric: true, render: (r) => r.hours[h], csv: (r) => r.hours[h] })),
    ],
  };

  const histogramTable = {
    rows: report.histogram,
    columns: [
      { label: "Montant à partir de", numeric: true, render: (r) => formatMoney(r.min), csv: (r) => csvMoney(r.min) },
      { label: "Jusqu'à (exclu)", numeric: true, render: (r) => formatMoney(r.max), csv: (r) => csvMoney(r.max) },
      { label: "Commandes", numeric: true, render: (r) => formatNumber(r.count), csv: (r) => r.count },
    ],
  };

  const statusTable = {
    rows: report.statuses.map((s) => ({ ...s, label: SHOP_STATUS[s.status]?.label ?? s.status })),
    columns: [
      { label: "Statut", render: (r) => r.label },
      { label: isPlatform ? "Parts de boutique" : "Commandes", numeric: true, render: (r) => formatNumber(r.count), csv: (r) => r.count },
    ],
  };

  const ratingRows = [5, 4, 3, 2, 1].map((star) => ({ label: `${star} ★`, star, value: report.ratings.distribution[star - 1] }));
  const ratingsTable = {
    rows: ratingRows,
    columns: [
      { label: "Note", render: (r) => `${r.star} étoile${r.star > 1 ? "s" : ""}`, csv: (r) => r.star },
      { label: "Avis", numeric: true, render: (r) => formatNumber(r.value), csv: (r) => r.value },
    ],
  };

  const kpiTiles = isPlatform
    ? [
        { label: "Chiffre d'affaires", kpi: kpis.revenue, money: true, hint: "Payé par les clients, livraison comprise" },
        { label: "Commandes payées", kpi: kpis.orders },
        { label: "Panier moyen", kpi: kpis.averageOrder, money: true },
        { label: "Commission de la plateforme", kpi: kpis.commission, money: true },
        { label: "Articles vendus", kpi: kpis.units },
        { label: "Clients acheteurs", kpi: kpis.customers },
        { label: "Taux de paiement abouti", kpi: kpis.conversionRate, percent: true, hint: "Paiements terminés qui ont abouti" },
        { label: "Nouveaux clients inscrits", kpi: report.platform.newCustomers },
      ]
    : [
        { label: "Ventes", kpi: kpis.revenue, money: true, hint: "Payé par les clients, livraison comprise" },
        { label: "Gains nets", kpi: kpis.net, money: true, hint: "Après commission de la plateforme" },
        { label: "Commandes payées", kpi: kpis.orders },
        { label: "Panier moyen", kpi: kpis.averageOrder, money: true },
        { label: "Articles vendus", kpi: kpis.units },
        { label: "Clients acheteurs", kpi: kpis.customers },
        { label: "Commission payée", kpi: kpis.commission, money: true, neutral: true },
        { label: "Taux de paiement abouti", kpi: kpis.conversionRate, percent: true, hint: "Paiements terminés qui ont abouti" },
      ];

  const kpiFormat = (tile) => (tile.money ? formatMoney : tile.percent ? formatPercent : formatNumber);
  const kpiTable = {
    rows: kpiTiles,
    columns: [
      { label: "Indicateur", render: (r) => r.label },
      { label: "Période choisie", numeric: true, render: (r) => kpiFormat(r)(r.kpi.current), csv: (r) => (r.money ? csvMoney(r.kpi.current) : csvDecimal(r.kpi.current)) },
      { label: "Période précédente", numeric: true, render: (r) => kpiFormat(r)(r.kpi.previous), csv: (r) => (r.money ? csvMoney(r.kpi.previous) : csvDecimal(r.kpi.previous)) },
    ],
  };

  return (
    <div className="px-2 md:px-7 py-5 flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-bold">{isPlatform ? "Analyse de la plateforme" : "Analyse de ma boutique"}</h1>
          <p className="text-sm">
            {rangeLabel(range)} · comparé au {previousText}
          </p>
        </div>
        <p className="text-xs" role="status">
          {loading
            ? "Actualisation…"
            : `Calculé le ${new Date(report.generatedAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} · fuseau ${timezone}`}
        </p>
      </header>

      <Filters filters={filters} onChange={setFilters} timezone={timezone} disabled={false} />
      {error && (
        <div role="alert" className="bg-white rounded-md p-3 text-sm text-[#b3261e] font-semibold">
          {error}
        </div>
      )}

      <div className={`flex flex-col gap-5 transition-opacity ${loading ? "opacity-70" : ""}`} aria-busy={loading}>
        <ChartCard title="Indicateurs clés" subtitle="Comparés à la période précédente de même durée" table={kpiTable} filename={file("indicateurs")}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {kpiTiles.map((tile) => (
              <div key={tile.label} className="border border-[#e7e7e7] rounded-md">
                <StatTile
                  label={tile.label}
                  value={kpiFormat(tile)(tile.kpi.current)}
                  kpi={tile.kpi}
                  format={kpiFormat(tile)}
                  points={tile.percent}
                  neutral={tile.neutral}
                  hint={tile.hint}
                />
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Évolution"
          subtitle={`${GRANULARITIES.find((g) => g.id === granularity)?.label} · en gris : ${previousText}`}
          table={trendTable}
          filename={file("evolution")}
          actions={
            <div role="group" aria-label="Indicateur affiché" className="flex flex-wrap gap-1">
              {metrics.map((m) => (
                <button key={m.key} type="button" aria-pressed={m.key === metric.key} className={segment(m.key === metric.key)} onClick={() => setMetricKey(m.key)}>
                  {m.label}
                </button>
              ))}
            </div>
          }
        >
          <TrendChart
            labels={labels}
            current={report.series.current.map((p) => p[metric.key])}
            previous={report.series.previous.map((p) => p[metric.key])}
            previousLabels={previousLabels}
            format={metricFormat}
            formatAxis={metricAxis}
            name={metric.label}
            summary={`${metric.label} par ${granularity === "day" ? "jour" : granularity === "week" ? "semaine" : "mois"} : ${metricFormat(
              kpis[metric.key]?.current ?? 0
            )} sur la période, contre ${metricFormat(kpis[metric.key]?.previous ?? 0)} sur la période précédente.`}
          />
        </ChartCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="Ventes par catégorie" subtitle="Prix des articles, hors livraison" table={categoriesTable} filename={file("categories")} empty={noSales}>
            <BarChart
              rows={report.categories.map((c) => ({ label: c.name, value: c.revenue }))}
              format={formatMoney}
              formatAxis={formatMoneyCompact}
              seriesName="Ventes d'articles"
              summary={`Catégorie en tête : ${report.categories[0]?.name ?? "aucune"}.`}
            />
          </ChartCard>
          <ChartCard title="Produits les plus vendus" subtitle="Les 10 premiers, par ventes d'articles" table={productsTable} filename={file("produits")} empty={noSales}>
            <BarChart
              rows={report.topProducts.map((p) => ({ label: p.name, value: p.revenue }))}
              format={formatMoney}
              formatAxis={formatMoneyCompact}
              seriesName="Ventes d'articles"
              summary={`Produit en tête : ${report.topProducts[0]?.name ?? "aucun"}.`}
            />
          </ChartCard>
          {isPlatform && (
            <ChartCard title="Boutiques les plus performantes" subtitle="Les 10 premières, livraison comprise" table={sellersTable} filename={file("boutiques")} empty={noSales}>
              <BarChart
                rows={report.topSellers.map((s) => ({ label: s.shopName, value: s.revenue }))}
                format={formatMoney}
                formatAxis={formatMoneyCompact}
                seriesName="Ventes"
                summary={`Boutique en tête : ${report.topSellers[0]?.shopName ?? "aucune"}.`}
              />
            </ChartCard>
          )}
          <ChartCard title="Régions de livraison" subtitle={`${salesWord}, livraison comprise`} table={regionsTable} filename={file("regions")} empty={noSales}>
            <BarChart
              rows={report.regions.map((r) => ({ label: r.region, value: r.revenue }))}
              format={formatMoney}
              formatAxis={formatMoneyCompact}
              seriesName={salesWord}
              summary={`Région en tête : ${report.regions[0]?.region ?? "aucune"}.`}
            />
          </ChartCard>
        </div>

        <ChartCard
          title="Quand les clients achètent"
          subtitle={`Commandes payées par jour et par heure (${timezone})`}
          table={heatmapTable}
          filename={file("jours-heures")}
          empty={noSales}
        >
          <HeatmapChart
            matrix={report.heatmap}
            summary={`Créneau le plus actif : ${WEEKDAYS[slot.day].toLowerCase()} entre ${slot.hour} h et ${slot.hour + 1} h, avec ${plural(slot.count, "commande")}.`}
          />
        </ChartCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="Montant des commandes" subtitle="Nombre de commandes par tranche de montant" table={histogramTable} filename={file("montants")} empty={noSales}>
            <HistogramChart bins={report.histogram} formatBin={binLabel} summary={`Répartition de ${plural(kpis.orders.current, "commande")} par montant.`} />
          </ChartCard>
          <ChartCard
            title="Préparation des commandes"
            subtitle={`Statut actuel des commandes payées sur la période · délai moyen jusqu'à la livraison : ${formatDuration(report.fulfillment.averageHours)}`}
            table={statusTable}
            filename={file("preparation")}
            empty={noSales}
          >
            <BarChart
              rows={statusTable.rows.map((s) => ({ label: s.label, value: s.count }))}
              format={formatNumber}
              formatAxis={integerAxis}
              seriesName="Commandes"
              summary={`${plural(report.fulfillment.delivered, "commande")} livrée${report.fulfillment.delivered > 1 ? "s" : ""}.`}
            />
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <Panel title="Clients">
            <p className="text-sm mb-3">
              {plural(report.customers.buyers, "client")} {report.customers.buyers > 1 ? "ont" : "a"} acheté sur la période.
            </p>
            <SegmentedBar
              label="Nouveaux clients et clients fidèles"
              parts={[
                { label: "Premier achat", value: report.customers.new },
                { label: "Déjà clients avant", value: report.customers.returning },
              ]}
            />
          </Panel>
          <Panel title="Paiements commencés">
            <p className="text-sm mb-3">
              {plural(report.checkout.started, "commande")} créée{report.checkout.started > 1 ? "s" : ""} · taux abouti :{" "}
              <strong>{formatPercent(report.checkout.conversionRate)}</strong>
            </p>
            <SegmentedBar
              label="Devenir des paiements commencés"
              parts={[
                { label: "Payés", value: report.checkout.paid },
                { label: "Abandonnés (délai dépassé)", value: report.checkout.expired },
                { label: "Annulés par le client", value: report.checkout.cancelled },
                { label: "En cours", value: report.checkout.waiting },
              ]}
            />
          </Panel>
          <ChartCard
            title="Avis clients"
            subtitle={
              report.ratings.count
                ? `${plural(report.ratings.count, "avis")} · note moyenne ${report.ratings.average.toLocaleString("fr-FR")} / 5`
                : "Aucun avis sur la période"
            }
            table={ratingsTable}
            filename={file("avis")}
            empty={report.ratings.count === 0}
            emptyText="Aucun avis sur la période."
          >
            <BarChart rows={ratingRows} format={formatNumber} formatAxis={integerAxis} seriesName="Avis" summary={`Note moyenne : ${report.ratings.average} sur 5.`} />
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <Panel title="Stock">
            <div className="grid grid-cols-3 gap-3 mb-3">
              <Figure label="Produits" value={formatNumber(report.stock.products)} />
              <Figure label="En rupture" value={formatNumber(report.stock.outOfStock)} />
              <Figure label={`Faible (≤ ${report.stock.threshold})`} value={formatNumber(report.stock.low)} />
            </div>
            {report.stock.lowest.length > 0 ? (
              <ul className="text-sm divide-y divide-[#e7e7e7]">
                {report.stock.lowest.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3 py-1.5">
                    <span className="truncate">{p.name}</span>
                    <span className="font-semibold tabular-nums shrink-0">{p.stock === 0 ? "Rupture" : `${p.stock} en stock`}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#666666]">Aucun produit en stock faible.</p>
            )}
            {!isPlatform && report.stock.lowest.length > 0 && (
              <Link to="/seller/dashboard/products" className="inline-block mt-3 text-sm font-semibold underline">
                Gérer mes produits
              </Link>
            )}
            <p className="text-xs text-[#666666] mt-2">État actuel, indépendant de la période.</p>
          </Panel>
          <Panel title={isPlatform ? "Retraits des vendeurs" : "Mes retraits"}>
            <div className="grid grid-cols-2 gap-3">
              <Figure label="Versés sur la période" value={formatMoney(report.payouts.paid.amount)} hint={plural(report.payouts.paid.count, "retrait")} />
              <Figure label="En attente" value={formatMoney(report.payouts.pending.amount)} hint={plural(report.payouts.pending.count, "demande")} />
            </div>
            <Link
              to={isPlatform ? "/admin/dashboard/payment-request" : "/seller/dashboard/payments"}
              className="inline-block mt-3 text-sm font-semibold underline"
            >
              {isPlatform ? "Traiter les demandes" : "Voir mes paiements"}
            </Link>
          </Panel>
          {isPlatform && (
            <Panel title="Comptes">
              <div className="grid grid-cols-2 gap-3">
                <Figure label="Vendeurs actifs" value={formatNumber(report.platform.sellers.active)} />
                <Figure label="En attente de validation" value={formatNumber(report.platform.sellers.pending)} />
                <Figure label="Désactivés" value={formatNumber(report.platform.sellers.deactive)} />
                <Figure label="Clients inscrits" value={formatNumber(report.platform.customers)} />
              </div>
              <p className="text-sm mt-3">
                Inscriptions de vendeurs sur la période : <strong>{formatNumber(report.platform.newSellers)}</strong>
              </p>
              {report.platform.sellers.pending > 0 && (
                <Link to="/admin/dashboard/seller-request" className="inline-block mt-2 text-sm font-semibold underline">
                  Valider les vendeurs en attente
                </Link>
              )}
            </Panel>
          )}
        </div>

        <p className="text-xs">
          Ventes = commandes payées, datées du paiement, en {report.currency.toUpperCase()}.
          {isPlatform ? "" : " Seule votre partie de chaque commande est comptée."} Les commandes d'avant la commission (phase 9) ont une
          commission de 0.
        </p>
      </div>
    </div>
  );
};

export default AnalyticsPage;
