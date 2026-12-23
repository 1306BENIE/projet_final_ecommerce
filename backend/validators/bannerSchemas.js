const { z } = require("zod");
const { isObjectIdOrHexString } = require("mongoose");
const { BANNER_LIMITS: L, BANNER_STATUSES, BANNER_TARGETS } = require("../models/bannerModel");
const { intParam } = require("./homeSchemas");
const { isValidYmd, daysBetween, todayIn } = require("../utiles/zonedDates");
const { analyticsTimezone } = require("../utiles/shopConfig");

const text = (label, min, max) =>
  z
    .string({ error: `${label} est obligatoire` })
    .trim()
    .min(min, { error: `${label} : au moins ${min} caractères` })
    .max(max, { error: `${label} : ${max} caractères maximum` });

const title = text("Le titre", L.TITLE_MIN, L.TITLE_MAX);

const objectId = (message) =>
  z.string({ error: message }).trim().refine((value) => isObjectIdOrHexString(value), { error: message });

// Date de diffusion « AAAA-MM-JJ », ou vide / null = sans limite.
const day = (label) =>
  z
    .union([z.string(), z.null()], { error: `${label} : date invalide (AAAA-MM-JJ)` })
    .optional()
    .transform((value) => (typeof value === "string" && value.trim() ? value.trim() : null))
    .refine((value) => value === null || isValidYmd(value), { error: `${label} : date invalide (AAAA-MM-JJ)` });

const position = z
  .number({ error: "L'ordre doit être un nombre entier" })
  .int({ error: "L'ordre doit être un nombre entier" })
  .min(0, { error: "L'ordre doit être compris entre 0 et 999" })
  .max(L.POSITION_MAX, { error: "L'ordre doit être compris entre 0 et 999" });

// Règles communes aux dates de diffusion. Zod exécute ce contrôle même si un
// champ est invalide : chaque règle vérifie d'abord que ses dates sont valides.
const checkSchedule = ({ startsOn, endsOn }, ctx) => {
  const valid = (value) => typeof value === "string" && isValidYmd(value);
  if (valid(endsOn) && endsOn < todayIn(analyticsTimezone())) {
    ctx.addIssue({ code: "custom", path: ["endsOn"], message: "La date de fin est déjà passée" });
  }
  if (valid(startsOn) && valid(endsOn)) {
    if (endsOn < startsOn) {
      ctx.addIssue({ code: "custom", path: ["endsOn"], message: "La date de fin doit suivre la date de début" });
    } else if (daysBetween(startsOn, endsOn) > L.SCHEDULE_DAYS_MAX) {
      ctx.addIssue({ code: "custom", path: ["endsOn"], message: "Diffusion trop longue : un an maximum" });
    }
  }
};

const scheduleShape = {
  position: position.default(L.POSITION_DEFAULT),
  startsOn: day("Date de début"),
  endsOn: day("Date de fin"),
};

// PUT /api/admin/banners/:id/schedule — ordre et dates d'une bannière diffusée.
const bannerScheduleSchema = z.object(scheduleShape).superRefine(checkSchedule);

// POST /api/admin/banners/:id/approve — la révision vue par l'admin, plus la diffusion.
const bannerApproveSchema = z
  .object({
    revision: z
      .number({ error: "Révision manquante : rechargez la page" })
      .int({ error: "Révision invalide" })
      .min(1, { error: "Révision invalide" }),
    ...scheduleShape,
  })
  .superRefine(checkSchedule);

// POST /api/admin/banners/:id/reject
const bannerRejectSchema = z.object({
  reason: text("Le motif du refus", L.REASON_MIN, L.REASON_MAX),
});

// Formulaire multipart du vendeur : tout arrive en chaîne.
const sellerBannerFieldsSchema = z.object({
  title,
  productId: objectId("Choisissez un de vos produits"),
});

// Formulaire multipart de l'admin : cible au choix, et diffusion.
const adminBannerFieldsSchema = z
  .object({
    title,
    targetKind: z.enum(BANNER_TARGETS, { error: "Destination invalide (produit, catégorie ou catalogue)" }),
    productId: z.string().optional(),
    categoryId: z.string().optional(),
    position: z
      .string()
      .optional()
      .transform((value) => (value && value.trim() ? value.trim() : String(L.POSITION_DEFAULT)))
      .pipe(intParam("L'ordre", 0, L.POSITION_MAX)),
    startsOn: day("Date de début"),
    endsOn: day("Date de fin"),
  })
  .superRefine((fields, ctx) => {
    if (fields.targetKind === "product" && !isObjectIdOrHexString(fields.productId ?? "")) {
      ctx.addIssue({ code: "custom", path: ["productId"], message: "Choisissez le produit mis en avant" });
    }
    if (fields.targetKind === "category" && !isObjectIdOrHexString(fields.categoryId ?? "")) {
      ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Choisissez la catégorie mise en avant" });
    }
    checkSchedule(fields, ctx);
  })
  .transform(({ targetKind, productId, categoryId, ...rest }) => ({
    ...rest,
    target: {
      kind: targetKind,
      ...(targetKind === "product" ? { productId: productId.trim() } : {}),
      ...(targetKind === "category" ? { categoryId: categoryId.trim() } : {}),
    },
  }));

// GET /api/admin/banners?status=pending&page=1&parPage=10
const adminBannerQuerySchema = z.object({
  status: z.enum(BANNER_STATUSES, { error: "Statut invalide" }).optional(),
  page: intParam("Page", 1, 1000).default(1),
  parPage: intParam("Bannières par page", 1, 50).default(10),
});

module.exports = {
  bannerScheduleSchema,
  bannerApproveSchema,
  bannerRejectSchema,
  sellerBannerFieldsSchema,
  adminBannerFieldsSchema,
  adminBannerQuerySchema,
};
