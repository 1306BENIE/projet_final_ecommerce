import React, { useMemo } from "react";
import Chart from "react-apexcharts";
import { baseOptions, INK, SERIES, PREVIOUS, SEQUENTIAL, EMPTY, SURFACE } from "./chartTheme";
import { WEEKDAYS, formatNumber, share } from "../../../utils/analytics";

// Le graphique est une image pour les lecteurs d'écran : le résumé la décrit,
// le tableau de la carte donne toutes les valeurs.
const Figure = ({ summary, children }) => (
  <div role="img" aria-label={summary} className="w-full min-w-0">
    {children}
  </div>
);

// ---------------------------------------------------------------- évolution
// Période choisie (bleu, aire légère) et période précédente (gris), une seule échelle.
export const TrendChart = ({ labels, current, previous, previousLabels, format, formatAxis, name, summary, height = 300 }) => {
  const options = useMemo(() => {
    const base = baseOptions();
    return {
      ...base,
      chart: { ...base.chart, type: "area" },
      colors: [SERIES[0], PREVIOUS],
      stroke: { width: [2, 2], curve: "straight", lineCap: "round" },
      fill: { type: "solid", opacity: [0.1, 0] },
      markers: { size: 0, strokeColors: SURFACE, strokeWidth: 2, hover: { size: 5 } },
      xaxis: {
        categories: labels,
        tickAmount: labels.length > 12 ? 8 : undefined,
        labels: { rotate: 0, hideOverlappingLabels: true, trim: false, style: { colors: INK.secondary } },
        axisBorder: { color: INK.axis },
        axisTicks: { show: false },
        tooltip: { enabled: false },
        crosshairs: { stroke: { color: INK.axis, width: 1, dashArray: 0 } },
      },
      yaxis: { min: 0, forceNiceScale: true, labels: { formatter: formatAxis, style: { colors: INK.secondary } } },
      legend: { ...base.legend, position: "top", horizontalAlign: "left" },
      tooltip: {
        ...base.tooltip,
        shared: true,
        intersect: false,
        y: {
          formatter: (value, { seriesIndex, dataPointIndex }) => {
            if (value === null || value === undefined) return "—";
            const when = seriesIndex === 1 && previousLabels[dataPointIndex] ? ` (${previousLabels[dataPointIndex]})` : "";
            return `${format(value)}${when}`;
          },
        },
      },
    };
  }, [labels, previousLabels, format, formatAxis]);

  // La période précédente peut avoir un intervalle de plus ou de moins (semaines, mois).
  const aligned = labels.map((_, i) => (i < previous.length ? previous[i] : null));
  const series = [
    { name: `${name} — période choisie`, data: current },
    { name: `${name} — période précédente`, data: aligned },
  ];

  return (
    <Figure summary={summary}>
      <Chart options={options} series={series} type="area" height={height} />
    </Figure>
  );
};

// --------------------------------------------------------- barres horizontales
// Une seule teinte : la longueur porte la valeur, le libellé porte l'identité.
export const BarChart = ({ rows, format, formatAxis, summary, seriesName }) => {
  const options = useMemo(() => {
    const base = baseOptions();
    const max = Math.max(0, ...rows.map((r) => r.value));
    return {
      ...base,
      chart: { ...base.chart, type: "bar" },
      colors: [SERIES[0]],
      plotOptions: {
        bar: {
          horizontal: true,
          borderRadius: 4,
          borderRadiusApplication: "end",
          barHeight: "60%",
          dataLabels: { position: "top" },
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (value) => format(value),
        textAnchor: "start",
        offsetX: 6,
        style: { colors: [INK.primary], fontWeight: 500, fontSize: "12px" },
      },
      xaxis: {
        categories: rows.map((r) => r.label),
        max: max > 0 ? max * 1.3 : 1, // place pour la valeur au bout de la barre
        tickAmount: 4,
        labels: { formatter: (v) => formatAxis(Number(v)), style: { colors: INK.secondary } },
        axisBorder: { color: INK.axis },
        axisTicks: { show: false },
      },
      yaxis: { labels: { maxWidth: 170, style: { colors: INK.primary, fontSize: "12px" } } },
      grid: { ...base.grid, xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
      tooltip: { ...base.tooltip, y: { formatter: (v) => format(v), title: { formatter: () => `${seriesName} :` } } },
    };
  }, [rows, format, formatAxis, seriesName]);

  return (
    <Figure summary={summary}>
      <Chart options={options} series={[{ name: seriesName, data: rows.map((r) => r.value) }]} type="bar" height={rows.length * 36 + 50} />
    </Figure>
  );
};

// ---------------------------------------------------------------- histogramme
// Colonnes jointives séparées par un filet blanc de 2 px.
export const HistogramChart = ({ bins, formatBin, summary }) => {
  const options = useMemo(() => {
    const base = baseOptions();
    return {
      ...base,
      chart: { ...base.chart, type: "bar" },
      colors: [SERIES[0]],
      plotOptions: { bar: { columnWidth: "100%", borderRadius: 4, borderRadiusApplication: "end" } },
      stroke: { show: true, width: 2, colors: [SURFACE] },
      xaxis: {
        categories: bins.map(formatBin),
        labels: { rotate: -35, hideOverlappingLabels: true, style: { colors: INK.secondary, fontSize: "11px" } },
        axisBorder: { color: INK.axis },
        axisTicks: { show: false },
      },
      yaxis: { min: 0, forceNiceScale: true, labels: { formatter: (v) => formatNumber(Math.round(v)), style: { colors: INK.secondary } } },
      tooltip: { ...base.tooltip, y: { formatter: (v) => `${formatNumber(v)} commande${v > 1 ? "s" : ""}`, title: { formatter: () => "" } } },
    };
  }, [bins, formatBin]);

  return (
    <Figure summary={summary}>
      <Chart options={options} series={[{ name: "Commandes", data: bins.map((b) => b.count) }]} type="bar" height={280} />
    </Figure>
  );
};

// -------------------------------------------------------------- carte de chaleur
// Lignes : jours (lundi en haut) ; colonnes : heures. Classes d'une seule teinte.
const heatRanges = (max) => {
  const ranges = [{ from: 0, to: 0, color: EMPTY, name: "0" }];
  if (max <= 0) return ranges;
  const step = Math.max(1, Math.ceil(max / SEQUENTIAL.length));
  SEQUENTIAL.forEach((color, i) => {
    const from = i * step + 1;
    const to = (i + 1) * step;
    if (from <= max) ranges.push({ from, to, color, name: from === to ? `${from}` : `${from}–${to}` });
  });
  return ranges;
};

export const HeatmapChart = ({ matrix, summary }) => {
  const max = Math.max(0, ...matrix.flat());
  const options = useMemo(() => {
    const base = baseOptions();
    return {
      ...base,
      chart: { ...base.chart, type: "heatmap" },
      plotOptions: { heatmap: { radius: 2, enableShades: false, useFillColorAsStroke: false, colorScale: { ranges: heatRanges(max) } } },
      stroke: { width: 2, colors: [SURFACE] },
      xaxis: {
        type: "category",
        labels: { formatter: (v) => (Number(v) % 3 === 0 ? `${v} h` : ""), rotate: 0, style: { colors: INK.secondary } },
        axisBorder: { show: false },
        axisTicks: { show: false },
        tooltip: { enabled: false },
      },
      yaxis: { labels: { style: { colors: INK.primary } } },
      legend: { ...base.legend, position: "bottom", horizontalAlign: "center" },
      tooltip: {
        ...base.tooltip,
        x: { formatter: (v) => `${v} h – ${Number(v) + 1} h` },
        y: { formatter: (v) => `${formatNumber(v)} commande${v > 1 ? "s" : ""}` },
      },
    };
  }, [max]);

  // ApexCharts dessine la première série en bas : on inverse pour avoir lundi en haut.
  const series = WEEKDAYS.map((day, d) => ({
    name: day,
    data: matrix[d].map((count, hour) => ({ x: String(hour), y: count })),
  })).reverse();

  return (
    <Figure summary={summary}>
      <Chart options={options} series={series} type="heatmap" height={320} />
    </Figure>
  );
};

// ------------------------------------------------------------- barre segmentée
// Un tout découpé en parts (fin, bords arrondis, 2 px de blanc entre les parts),
// avec une légende chiffrée : la couleur n'est jamais seule.
export const SegmentedBar = ({ parts, format = formatNumber, label }) => {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const visible = parts.map((p, i) => ({ ...p, color: SERIES[i] })).filter((p) => p.value > 0);
  return (
    <div>
      <div className="flex w-full h-2 rounded-full overflow-hidden gap-[2px] bg-white" role="img" aria-label={label}>
        {total === 0 ? (
          <div className="w-full" style={{ background: EMPTY }} />
        ) : (
          visible.map((p) => <div key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />)
        )}
      </div>
      <ul className="mt-3 flex flex-col gap-1.5 text-sm text-[#191919]">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ background: SERIES[i] }} />
            <span className="flex-1">{p.label}</span>
            <span className="font-semibold tabular-nums">{format(p.value)}</span>
            <span className="text-[#666666] tabular-nums w-14 text-right">{total ? `${share(p.value, total).toLocaleString("fr-FR")} %` : "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
