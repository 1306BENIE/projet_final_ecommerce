// Outils d'affichage des statistiques : périodes, libellés, évolutions.
// Les chiffres viennent du serveur ; rien n'est recalculé ici.
import { CURRENCY, CURRENCY_DIGITS } from "./money";

export const DEFAULT_TIMEZONE = "Africa/Abidjan";

// Périodes proposées (en jours, aujourd'hui compris).
export const PRESETS = [
  { id: "7d", label: "7 jours", days: 7 },
  { id: "30d", label: "30 jours", days: 30 },
  { id: "90d", label: "90 jours", days: 90 },
  { id: "12m", label: "12 mois", days: 365 },
];

export const GRANULARITIES = [
  { id: "", label: "Automatique" },
  { id: "day", label: "Par jour" },
  { id: "week", label: "Par semaine" },
  { id: "month", label: "Par mois" },
];

export const WEEKDAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// --- Dates locales « AAAA-MM-JJ » (calcul en UTC, sans décalage horaire) ---

export const todayIn = (timeZone = DEFAULT_TIMEZONE) => {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
      new Date()
    );
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

const toUtcDate = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const addDays = (ymd, n) => {
  const date = toUtcDate(ymd);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
};

export const presetRange = (preset, timeZone) => {
  const to = todayIn(timeZone);
  return { from: addDays(to, -(preset.days - 1)), to };
};

const dateFormat = (options) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...options });
const shortDay = dateFormat({ day: "numeric", month: "short" });
const longDay = dateFormat({ day: "numeric", month: "short", year: "numeric" });
const monthYear = dateFormat({ month: "short", year: "numeric" });

// Libellé d'un intervalle de la courbe : « 2 nov. », « sem. du 2 nov. », « nov. 2026 ».
// refYear : l'année est ajoutée quand elle diffère (« sem. du 29 déc. 2025 »).
export const periodLabel = (key, granularity, refYear) => {
  const date = toUtcDate(key);
  if (granularity === "month") return monthYear.format(date);
  const day = key.slice(0, 4) === refYear ? shortDay.format(date) : longDay.format(date);
  return granularity === "week" ? `sem. du ${day}` : day;
};

export const dayLabel = (ymd) => longDay.format(toUtcDate(ymd));

export const rangeLabel = (range) => (range ? `${dayLabel(range.from)} – ${dayLabel(range.to)}` : "");

// --- Nombres ---

const integer = new Intl.NumberFormat("fr-FR");
export const formatNumber = (value) => (value === null || value === undefined ? "—" : integer.format(value));

const percent = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const formatPercent = (value) => (value === null || value === undefined ? "—" : `${percent.format(value)} %`);

const compactMoney = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: CURRENCY,
  notation: "compact",
  maximumFractionDigits: 1,
});
// Axes des graphiques : 12 500 € → « 12,5 k€ ».
export const formatMoneyCompact = (minor) => compactMoney.format(minor / 10 ** CURRENCY_DIGITS);

const compactNumber = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });
export const formatNumberCompact = (value) => compactNumber.format(value);

// Délai moyen : 5,5 h ou 2 j 4 h.
export const formatDuration = (hours) => {
  if (hours === null || hours === undefined) return "—";
  if (hours < 24) return `${percent.format(hours)} h`;
  const days = Math.floor(hours / 24);
  const rest = Math.round(hours - days * 24);
  return rest ? `${days} j ${rest} h` : `${days} j`;
};

// Évolution en % par rapport à la période précédente (null si elle était à 0).
export const change = (current, previous) => {
  if (current === null || current === undefined || previous === null || previous === undefined) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
};

// Part en % (arrondie à 0,1).
export const share = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 0);
