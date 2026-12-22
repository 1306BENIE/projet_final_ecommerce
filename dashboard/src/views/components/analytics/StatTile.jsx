import React from "react";
import { change, formatPercent } from "../../../utils/analytics";
import { INK } from "./chartTheme";

// Évolution par rapport à la période précédente : flèche + signe + couleur
// (la couleur n'est jamais seule). neutral : pas de bon ou mauvais sens.
// points : écart en points (pour un taux), au lieu d'une variation en %.
const Delta = ({ current, previous, neutral, points }) => {
  const value = points
    ? current === null || current === undefined || previous === null || previous === undefined
      ? null
      : current - previous
    : change(current, previous);
  if (value === null) {
    return <span className="text-xs text-[#666666]">Pas de comparaison possible</span>;
  }
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return <span className="text-xs text-[#666666]">= stable</span>;
  const up = rounded > 0;
  const color = neutral ? INK.secondary : up ? INK.up : INK.down;
  return (
    <span className="text-xs font-semibold" style={{ color }}>
      <span aria-hidden="true">{up ? "▲" : "▼"} </span>
      <span className="sr-only">{up ? "En hausse de" : "En baisse de"} </span>
      {up ? "+" : "−"}
      {points ? `${Math.abs(rounded).toLocaleString("fr-FR")} pt${Math.abs(rounded) >= 2 ? "s" : ""}` : formatPercent(Math.abs(rounded))}
    </span>
  );
};

// Chiffre clé : libellé, valeur, évolution, et la valeur précédente en clair.
// flat : simple filet, pour une tuile posée dans une carte.
const StatTile = ({ label, value, kpi, format, neutral = false, points = false, hint, flat = false }) => (
  <div className={`bg-white rounded-md p-4 flex flex-col gap-1 min-w-0 ${flat ? "border border-[#e7e7e7]" : "shadow-sm"}`}>
    <span className="text-sm text-[#666666]">{label}</span>
    <span className="text-2xl font-semibold text-[#191919] break-words">{value}</span>
    {kpi && (
      <span className="flex flex-wrap items-baseline gap-x-2">
        <Delta current={kpi.current} previous={kpi.previous} neutral={neutral} points={points} />
        <span className="text-xs text-[#666666]">avant : {format(kpi.previous)}</span>
      </span>
    )}
    {hint && <span className="text-xs text-[#666666]">{hint}</span>}
  </div>
);

export default StatTile;
