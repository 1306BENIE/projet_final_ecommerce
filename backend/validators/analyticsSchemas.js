const { z } = require("zod");
const { isValidYmd, daysBetween } = require("../utiles/zonedDates");

const GRANULARITIES = ["day", "week", "month"];

const ANALYTICS_LIMITS = Object.freeze({
  MAX_DAYS: 731, // deux ans
  MAX_DAYS_BY_DAY: 366, // au-delà d'un an, une courbe par jour devient illisible
});

const ymd = (label) =>
  z
    .string({ error: `${label} : date attendue (AAAA-MM-JJ)` })
    .refine(isValidYmd, { error: `${label} : date invalide (AAAA-MM-JJ)` });

// Les règles sur la période ne s'appliquent qu'avec deux dates valides : zod
// les évalue toutes, même quand une règle précédente a déjà échoué.
const bothDates = (q) => isValidYmd(q.from) && isValidYmd(q.to);

// GET /api/admin/analytics et /api/seller/analytics
// ?from=2026-11-01&to=2026-11-30&granularity=day — dates locales, incluses.
// Sans dates : les 30 derniers jours. Sans granularité : choisie selon la durée.
const analyticsQuerySchema = z
  .object({
    from: ymd("Date de début").optional(),
    to: ymd("Date de fin").optional(),
    granularity: z.enum(GRANULARITIES, { error: "Regroupement invalide (day, week ou month)" }).optional(),
  })
  .refine((q) => (q.from === undefined) === (q.to === undefined), {
    error: "Indiquez la date de début et la date de fin",
  })
  .refine((q) => !bothDates(q) || q.from <= q.to, {
    error: "La date de début doit précéder la date de fin",
  })
  .refine((q) => !bothDates(q) || q.from > q.to || daysBetween(q.from, q.to) <= ANALYTICS_LIMITS.MAX_DAYS, {
    error: "Période trop longue : deux ans maximum",
  })
  .refine(
    (q) =>
      !bothDates(q) ||
      q.from > q.to ||
      q.granularity !== "day" ||
      daysBetween(q.from, q.to) <= ANALYTICS_LIMITS.MAX_DAYS_BY_DAY,
    { error: "Au-delà d'un an, regroupez par semaine ou par mois" }
  );

module.exports = { analyticsQuerySchema, GRANULARITIES, ANALYTICS_LIMITS };
