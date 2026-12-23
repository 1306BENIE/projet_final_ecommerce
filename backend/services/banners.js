const HttpError = require("../utiles/httpError");
const bannerModel = require("../models/bannerModel");
const productModel = require("../models/productModel");
const categoryModel = require("../models/categoryModel");
const { uploadImage, destroyImage } = require("../utiles/cloudinary");
const { visibleSellerIds } = require("./storefront");
const { analyticsTimezone } = require("../utiles/shopConfig");
const { zonedMidnight, addDays, todayIn } = require("../utiles/zonedDates");

const { BANNER_LIMITS: L } = bannerModel;

const FOLDER = "banners";
// Cloudinary recadre chaque bannière au même format (8:3) dès l'envoi, en
// gardant la zone la plus intéressante de l'image : le carrousel reste régulier
// et l'original, parfois énorme, n'est jamais servi.
const UPLOAD_OPTIONS = { transformation: [{ width: 1600, height: 600, crop: "fill", gravity: "auto" }] };

const NOT_FOUND = "Bannière introuvable";
const IMAGE_REQUIRED = "Une image est obligatoire (JPEG, PNG, WebP ou GIF)";
const OPEN_LIMIT = `${L.SELLER_OPEN_MAX} bannières au plus en attente ou diffusées : supprimez-en une pour en proposer une autre`;
const OPEN = { $in: ["pending", "approved"] };

const SELLER_REFS = [{ path: "target.productId", select: "name slug" }];
const ADMIN_REFS = [
  { path: "sellerId", select: "name email status shopInfo.shopName" },
  { path: "target.productId", select: "name slug" },
  { path: "target.categoryId", select: "name slug" },
  { path: "reviewedBy", select: "name" },
];

const uploadBanner = (file) => uploadImage(file.filepath, FOLDER, UPLOAD_OPTIONS);

// ---------------------------------------------------------------------------
// Dates de diffusion : l'admin choisit des jours (AAAA-MM-JJ) dans le fuseau de
// la boutique ; la base garde la fenêtre [startsAt, endsAt[ en instants UTC.
// endsOn est inclus : la bannière disparaît à minuit, le lendemain.
const toWindow = ({ startsOn, endsOn }, tz = analyticsTimezone()) => ({
  startsAt: startsOn ? zonedMidnight(startsOn, tz) : null,
  endsAt: endsOn ? zonedMidnight(addDays(endsOn, 1), tz) : null,
});

const fromWindow = ({ startsAt, endsAt }, tz) => ({
  startsOn: startsAt ? todayIn(tz, new Date(startsAt)) : null,
  endsOn: endsAt ? todayIn(tz, new Date(new Date(endsAt).getTime() - 1)) : null,
});

// État de diffusion d'une bannière approuvée : en ligne, programmée ou terminée.
const diffusionOf = (banner, now) => {
  if (banner.status !== "approved") return null;
  if (banner.endsAt && new Date(banner.endsAt) <= now) return "ended";
  if (banner.startsAt && new Date(banner.startsAt) > now) return "scheduled";
  return "live";
};

// Filtre des bannières en ligne à cet instant (null = sans limite).
const liveFilter = (now) => ({
  status: "approved",
  $and: [
    { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
    { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
  ],
});

// Forme renvoyée au dashboard : jamais l'identifiant Cloudinary.
const toView = (banner, tz = analyticsTimezone(), now = new Date()) => {
  const { image, __v, ...rest } = banner;
  return { ...rest, imageUrl: image?.url, ...fromWindow(banner, tz), diffusion: diffusionOf(banner, now) };
};

const loadView = async (id, refs) => toView(await bannerModel.findById(id).populate(refs).lean());

// ---------------------------------------------------------------------------
// Vitrine : bannières approuvées, dans leurs dates, dont la destination est
// visible (vendeur actif, produit et catégorie existants). Lien sous forme de
// slug, résolu à chaque lecture : renommer un produit ne casse rien.
const publicBanners = async (now = new Date()) => {
  // Marge : certaines bannières peuvent être écartées (vendeur suspendu...).
  const banners = await bannerModel
    .find(liveFilter(now))
    .sort({ position: 1, reviewedAt: -1, _id: -1 })
    .limit(L.PUBLIC_MAX * 4)
    .select("title image.url target author sellerId")
    .lean();
  if (banners.length === 0) return [];

  const idsOf = (kind, key) => banners.filter((b) => b.target.kind === kind).map((b) => b.target[key]);
  const [products, categories, sellerIds] = await Promise.all([
    productModel
      .find({ _id: { $in: idsOf("product", "productId") } })
      .select("slug sellerId")
      .lean(),
    categoryModel
      .find({ _id: { $in: idsOf("category", "categoryId") } })
      .select("slug")
      .lean(),
    visibleSellerIds(),
  ]);
  const visibleSellers = new Set(sellerIds.map(String));
  const productById = new Map(products.map((p) => [String(p._id), p]));
  const categoryById = new Map(categories.map((c) => [String(c._id), c]));

  const slugOf = ({ kind, productId, categoryId }) => {
    if (kind === "catalog") return null;
    if (kind === "category") return categoryById.get(String(categoryId))?.slug;
    const product = productById.get(String(productId));
    return product && visibleSellers.has(String(product.sellerId)) ? product.slug : undefined;
  };

  const result = [];
  for (const banner of banners) {
    if (banner.author === "seller" && !visibleSellers.has(String(banner.sellerId))) continue;
    const slug = slugOf(banner.target);
    if (slug === undefined) continue; // destination disparue ou masquée
    result.push({ _id: banner._id, title: banner.title, imageUrl: banner.image.url, target: { kind: banner.target.kind, slug } });
    if (result.length === L.PUBLIC_MAX) break;
  }
  return result;
};

// ---------------------------------------------------------------------------
// Vendeur : propose des bannières vers SES produits ; l'admin les valide.

const countOpen = (sellerId, exceptId) =>
  bannerModel.countDocuments({ sellerId, status: OPEN, ...(exceptId ? { _id: { $ne: exceptId } } : {}) });

const ensureOwnProduct = async (sellerId, productId) => {
  if (!(await productModel.exists({ _id: productId, sellerId }))) {
    throw new HttpError(400, "Produit introuvable parmi les vôtres");
  }
};

const sellerList = async (sellerId) => {
  const tz = analyticsTimezone();
  const now = new Date();
  const banners = await bannerModel.find({ sellerId }).sort({ createdAt: -1, _id: -1 }).populate(SELLER_REFS).lean();
  return {
    banners: banners.map((banner) => toView(banner, tz, now)),
    open: banners.filter((b) => b.status !== "rejected").length,
    openMax: L.SELLER_OPEN_MAX,
  };
};

const sellerCreate = async (sellerId, { title, productId }, file) => {
  if (!file) throw new HttpError(400, IMAGE_REQUIRED);
  await ensureOwnProduct(sellerId, productId);
  if ((await countOpen(sellerId)) >= L.SELLER_OPEN_MAX) throw new HttpError(409, OPEN_LIMIT);

  const image = await uploadBanner(file);
  let banner;
  try {
    banner = await bannerModel.create({
      author: "seller",
      sellerId,
      title,
      image,
      target: { kind: "product", productId },
    });
  } catch (error) {
    await destroyImage(image.publicId);
    throw error;
  }
  // Deux envois simultanés peuvent passer le premier contrôle : on recompte.
  if ((await countOpen(sellerId)) > L.SELLER_OPEN_MAX) {
    await bannerModel.deleteOne({ _id: banner._id });
    await destroyImage(image.publicId);
    throw new HttpError(409, OPEN_LIMIT);
  }
  return loadView(banner._id, SELLER_REFS);
};

// Toute modification renvoie la bannière en validation (nouvelle révision) :
// une image approuvée ne peut pas être remplacée sans que l'admin la revoie.
const sellerUpdate = async (sellerId, id, { title, productId }, file) => {
  const banner = await bannerModel.findOne({ _id: id, sellerId }).lean();
  if (!banner) throw new HttpError(404, NOT_FOUND);

  const unchanged = !file && title === banner.title && productId === String(banner.target.productId);
  if (unchanged) return { banner: await loadView(id, SELLER_REFS), changed: false };

  await ensureOwnProduct(sellerId, productId);
  if (banner.status === "rejected" && (await countOpen(sellerId, banner._id)) >= L.SELLER_OPEN_MAX) {
    throw new HttpError(409, OPEN_LIMIT);
  }

  const image = file ? await uploadBanner(file) : null;
  const updated = await bannerModel.findOneAndUpdate(
    // Révision lue plus haut : deux onglets ne s'écrasent pas en silence.
    { _id: id, sellerId, revision: banner.revision },
    {
      $set: { title, target: { kind: "product", productId }, status: "pending", ...(image ? { image } : {}) },
      $inc: { revision: 1 },
      $unset: { rejectionReason: 1, reviewedAt: 1, reviewedBy: 1 },
    },
    { new: true }
  );
  if (!updated) {
    if (image) await destroyImage(image.publicId);
    throw new HttpError(409, "La bannière a été modifiée entre-temps, rechargez la page");
  }
  if (image) await destroyImage(banner.image.publicId);
  return { banner: await loadView(id, SELLER_REFS), changed: true };
};

const sellerDelete = async (sellerId, id) => {
  const banner = await bannerModel.findOneAndDelete({ _id: id, sellerId });
  if (!banner) throw new HttpError(404, NOT_FOUND);
  await destroyImage(banner.image.publicId);
  return banner._id;
};

// Un produit supprimé emporte ses bannières (et leurs images).
const deleteBannersOfProduct = async (productId) => {
  const banners = await bannerModel.find({ "target.productId": productId }).select("image.publicId").lean();
  if (banners.length === 0) return;
  await bannerModel.deleteMany({ _id: { $in: banners.map((b) => b._id) } });
  await Promise.all(banners.map((b) => destroyImage(b.image.publicId)));
};

// ---------------------------------------------------------------------------
// Admin : valide les propositions, règle l'ordre et les dates, crée les siennes.

const ADMIN_SORTS = {
  pending: { createdAt: 1, _id: 1 }, // la plus ancienne demande d'abord
  approved: { position: 1, reviewedAt: -1, _id: -1 }, // ordre du carrousel
  rejected: { reviewedAt: -1, _id: -1 },
};

const adminList = async ({ status, page, parPage }) => {
  const filter = status ? { status } : {};
  const tz = analyticsTimezone();
  const now = new Date();
  const [rows, totalBanner, byStatus] = await Promise.all([
    bannerModel
      .find(filter)
      .sort(ADMIN_SORTS[status] || { createdAt: -1, _id: -1 })
      .skip((page - 1) * parPage)
      .limit(parPage)
      .populate(ADMIN_REFS)
      .lean(),
    bannerModel.countDocuments(filter),
    bannerModel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const { _id, count } of byStatus) counts[_id] = count;
  return { banners: rows.map((banner) => toView(banner, tz, now)), totalBanner, counts };
};

const ensureTargetExists = async ({ kind, productId, categoryId }) => {
  if (kind === "product" && !(await productModel.exists({ _id: productId }))) {
    throw new HttpError(400, "Produit introuvable");
  }
  if (kind === "category" && !(await categoryModel.exists({ _id: categoryId }))) {
    throw new HttpError(400, "Catégorie introuvable");
  }
};

// Bannière de l'admin : diffusée tout de suite (selon ses dates), sans validation.
const adminCreate = async (adminId, { title, target, position, startsOn, endsOn }, file) => {
  if (!file) throw new HttpError(400, IMAGE_REQUIRED);
  await ensureTargetExists(target);
  const image = await uploadBanner(file);
  let banner;
  try {
    banner = await bannerModel.create({
      author: "admin",
      createdBy: adminId,
      title,
      image,
      target,
      status: "approved",
      position,
      ...toWindow({ startsOn, endsOn }),
      reviewedAt: new Date(),
      reviewedBy: adminId,
    });
  } catch (error) {
    await destroyImage(image.publicId);
    throw error;
  }
  return loadView(banner._id, ADMIN_REFS);
};

// Modification complète : seulement les bannières de l'admin. Celles des
// vendeurs restent leur contenu (l'admin les approuve, refuse ou programme).
const adminUpdate = async (id, { title, target, position, startsOn, endsOn }, file) => {
  const banner = await bannerModel.findById(id).lean();
  if (!banner) throw new HttpError(404, NOT_FOUND);
  if (banner.author !== "admin") {
    throw new HttpError(403, "La bannière d'un vendeur ne se modifie pas : approuvez-la, refusez-la ou programmez-la");
  }
  await ensureTargetExists(target);
  const image = file ? await uploadBanner(file) : null;
  const updated = await bannerModel.findOneAndUpdate(
    { _id: id, revision: banner.revision },
    {
      $set: { title, target, position, ...toWindow({ startsOn, endsOn }), ...(image ? { image } : {}) },
      $inc: { revision: 1 },
    },
    { new: true }
  );
  if (!updated) {
    if (image) await destroyImage(image.publicId);
    throw new HttpError(409, "La bannière a été modifiée entre-temps, rechargez la page");
  }
  if (image) await destroyImage(banner.image.publicId);
  return loadView(id, ADMIN_REFS);
};

// Approuve la révision que l'admin a vue, et règle sa diffusion.
const approve = async (adminId, id, { revision, position, startsOn, endsOn }) => {
  const updated = await bannerModel.findOneAndUpdate(
    { _id: id, status: "pending", revision },
    {
      $set: { status: "approved", position, ...toWindow({ startsOn, endsOn }), reviewedAt: new Date(), reviewedBy: adminId },
      $unset: { rejectionReason: 1 },
    },
    { new: true }
  );
  if (!updated) {
    const current = await bannerModel.findById(id).select("status").lean();
    if (!current) throw new HttpError(404, NOT_FOUND);
    if (current.status !== "pending") throw new HttpError(409, "Cette bannière a déjà été traitée");
    throw new HttpError(409, "Le vendeur a modifié la bannière entre-temps : vérifiez la nouvelle version");
  }
  return loadView(id, ADMIN_REFS);
};

// Refuse une proposition, ou retire une bannière de vendeur déjà diffusée.
const reject = async (adminId, id, reason) => {
  const updated = await bannerModel.findOneAndUpdate(
    { _id: id, author: "seller", status: OPEN },
    { $set: { status: "rejected", rejectionReason: reason, reviewedAt: new Date(), reviewedBy: adminId } },
    { new: true }
  );
  if (!updated) {
    const current = await bannerModel.findById(id).select("status author").lean();
    if (!current) throw new HttpError(404, NOT_FOUND);
    if (current.author === "admin") throw new HttpError(409, "Supprimez plutôt votre propre bannière");
    throw new HttpError(409, "Cette bannière est déjà refusée");
  }
  return loadView(id, ADMIN_REFS);
};

// Ordre et dates d'une bannière approuvée.
const schedule = async (id, { position, startsOn, endsOn }) => {
  const updated = await bannerModel.findOneAndUpdate(
    { _id: id, status: "approved" },
    { $set: { position, ...toWindow({ startsOn, endsOn }) } },
    { new: true }
  );
  if (!updated) {
    if (!(await bannerModel.exists({ _id: id }))) throw new HttpError(404, NOT_FOUND);
    throw new HttpError(409, "Seule une bannière approuvée se programme");
  }
  return loadView(id, ADMIN_REFS);
};

const adminDelete = async (id) => {
  const banner = await bannerModel.findByIdAndDelete(id);
  if (!banner) throw new HttpError(404, NOT_FOUND);
  await destroyImage(banner.image.publicId);
  return banner._id;
};

module.exports = {
  publicBanners,
  sellerList,
  sellerCreate,
  sellerUpdate,
  sellerDelete,
  deleteBannersOfProduct,
  adminList,
  adminCreate,
  adminUpdate,
  approve,
  reject,
  schedule,
  adminDelete,
  toWindow,
};
