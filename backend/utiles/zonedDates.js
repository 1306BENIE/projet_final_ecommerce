// Calendrier dans un fuseau horaire donné, sans bibliothèque : les dates
// « locales » sont des chaînes AAAA-MM-JJ, converties en instants UTC au
// dernier moment. Gère l'heure d'été (deux passes de correction).

const DAY_MS = 24 * 60 * 60 * 1000;
const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

// Décalage du fuseau par rapport à UTC à cet instant, en millisecondes.
const offsetMs = (timeZone, instant) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const v = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
  const asUtc = Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute, v.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
};

// « AAAA-MM-JJ » → [année, mois, jour], ou null si la date n'existe pas (2026-02-30).
const parseYmd = (value) => {
  const match = YMD.exec(value ?? "");
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? [y, m, d] : null;
};

const isValidYmd = (value) => parseYmd(value) !== null;

const toYmd = (date) => date.toISOString().slice(0, 10);

// Jour local + n jours (n peut être négatif).
const addDays = (ymd, n) => {
  const [y, m, d] = parseYmd(ymd);
  return toYmd(new Date(Date.UTC(y, m - 1, d + n)));
};

const addMonths = (ymd, n) => {
  const [y, m] = parseYmd(ymd);
  return toYmd(new Date(Date.UTC(y, m - 1 + n, 1)));
};

// Nombre de jours de a à b inclus.
const daysBetween = (a, b) => {
  const [ya, ma, da] = parseYmd(a);
  const [yb, mb, db] = parseYmd(b);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / DAY_MS) + 1;
};

// Lundi de la semaine qui contient ce jour.
const startOfWeek = (ymd) => {
  const [y, m, d] = parseYmd(ymd);
  const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // lundi = 0
  return addDays(ymd, -weekday);
};

const startOfMonth = (ymd) => `${ymd.slice(0, 7)}-01`;

// Minuit local de ce jour, en instant UTC.
const zonedMidnight = (ymd, timeZone) => {
  const [y, m, d] = parseYmd(ymd);
  const guess = Date.UTC(y, m - 1, d);
  let instant = guess - offsetMs(timeZone, new Date(guess));
  instant = guess - offsetMs(timeZone, new Date(instant));
  return new Date(instant);
};

// Date du jour dans le fuseau.
const todayIn = (timeZone, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

module.exports = {
  isValidYmd,
  addDays,
  addMonths,
  daysBetween,
  startOfWeek,
  startOfMonth,
  zonedMidnight,
  todayIn,
};
