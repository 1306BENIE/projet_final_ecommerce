// Thème commun des graphiques (ApexCharts) : surface blanche, encres neutres,
// palette catégorielle validée pour les daltoniens (ordre fixe, jamais cyclé),
// rampe séquentielle d'une seule teinte pour les intensités.

export const SURFACE = "#ffffff";

export const INK = {
  primary: "#191919",
  secondary: "#666666",
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  up: "#006c10", // évolution favorable (avec ▲ : jamais la couleur seule)
  down: "#b3261e", // évolution défavorable (avec ▼)
};

// Catégorielle, dans cet ordre : bleu, orange, turquoise, jaune.
export const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600"];

// Période précédente : gris neutre (3,4:1 sur blanc), toujours nommé dans la légende.
export const PREVIOUS = "#8a8a8a";

// Séquentielle bleue, du plus clair au plus foncé ; EMPTY pour « aucune valeur ».
export const SEQUENTIAL = ["#9dc8f7", "#6aabf1", "#338ced", "#1b64be", "#0e3d7e"];
export const EMPTY = "#f2f2f2";

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const baseOptions = () => ({
  chart: {
    fontFamily: FONT,
    foreColor: INK.secondary,
    background: "transparent",
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: false },
    parentHeightOffset: 0,
  },
  dataLabels: { enabled: false },
  grid: { borderColor: INK.grid, strokeDashArray: 0, padding: { left: 8, right: 16 } },
  legend: {
    fontSize: "13px",
    labels: { colors: INK.primary },
    markers: { size: 6 },
    itemMargin: { horizontal: 12 },
  },
  tooltip: { theme: "light", style: { fontSize: "13px" } },
  states: { active: { filter: { type: "none" } } },
});
