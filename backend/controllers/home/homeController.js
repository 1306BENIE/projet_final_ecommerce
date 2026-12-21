const responseReturn = require("../../utiles/response");
const categoryModel = require("../../models/categoryModel");
const productModel = require("../../models/productModel");
const { productSlugSchema } = require("../../validators/homeSchemas");
const { visibleSellerIds, PUBLIC_FIELDS, withRefs, toPublicProduct } = require("../../services/storefront");

const NOT_FOUND = "Produit introuvable";

// _id en second critère : l'ordre reste stable entre deux pages même à date ou prix égal.
const SORT = {
  newest: { createdAt: -1, _id: -1 },
  "price-asc": { finalPrice: 1, _id: 1 },
  "price-desc": { finalPrice: -1, _id: -1 },
  rating: { rating: -1, _id: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Liste publique : champs publics, catégorie et boutique, forme stable.
const findPublic = async (filter, sort, { skip = 0, limit }) => {
  const docs = await withRefs(productModel.find(filter).select(PUBLIC_FIELDS).sort(sort).skip(skip).limit(limit)).lean();
  return docs.map(toPublicProduct);
};

class homeController {
  // GET /api/home/categories — public
  categories = async (req, res) => {
    const categories = await categoryModel
      .find()
      .select("name slug image")
      .collation({ locale: "fr" }) // tri alphabétique qui respecte les accents
      .sort({ name: 1 })
      .limit(200)
      .lean();
    return responseReturn(res, 200, { categories });
  };

  // GET /api/home/sections — public : blocs de la page d'accueil
  sections = async (req, res) => {
    const sellerId = { $in: await visibleSellerIds() };
    const [featured, latest, topRated, discounted] = await Promise.all([
      findPublic({ sellerId, stock: { $gt: 0 } }, SORT.newest, { limit: 12 }),
      findPublic({ sellerId }, SORT.newest, { limit: 9 }),
      // Seulement des produits réellement notés (les avis arrivent en phase 7).
      findPublic({ sellerId, rating: { $gt: 0 } }, SORT.rating, { limit: 9 }),
      findPublic({ sellerId, discount: { $gt: 0 } }, { discount: -1, _id: -1 }, { limit: 9 }),
    ]);
    return responseReturn(res, 200, { featured, latest, topRated, discounted });
  };

  // GET /api/home/products?category=&q=&minPrice=&maxPrice=&rating=&sort=&page=&parPage= — public
  // Filtrage, tri et pagination faits par MongoDB (jamais en mémoire).
  products = async (req, res) => {
    const { category, q, minPrice, maxPrice, rating, sort, page, parPage } = req.validQuery;
    const empty = { products: [], total: 0, page, parPage, priceRange: { min: 0, max: 0 }, category: null };

    // Lectures indépendantes lancées en parallèle (chaque aller-retour vers la base compte).
    const [sellerIds, categoryInfo] = await Promise.all([
      visibleSellerIds(),
      category ? categoryModel.findOne({ slug: category }).select("name slug").lean() : null,
    ]);
    if (category && !categoryInfo) return responseReturn(res, 200, empty);
    const filter = { sellerId: { $in: sellerIds } };
    if (categoryInfo) filter.categoryId = categoryInfo._id;
    if (q) {
      const pattern = { $regex: escapeRegex(q), $options: "i" };
      filter.$or = [{ name: pattern }, { brand: pattern }];
    }
    if (rating) filter.rating = { $gte: rating };

    // Les bornes du curseur de prix ignorent le filtre de prix lui-même.
    const pricedFilter = { ...filter };
    if (minPrice !== undefined || maxPrice !== undefined) {
      pricedFilter.finalPrice = {
        ...(minPrice !== undefined && { $gte: minPrice }),
        ...(maxPrice !== undefined && { $lte: maxPrice }),
      };
    }

    const [products, total, [range]] = await Promise.all([
      findPublic(pricedFilter, SORT[sort], { skip: (page - 1) * parPage, limit: parPage }),
      productModel.countDocuments(pricedFilter),
      productModel.aggregate([
        { $match: filter },
        { $group: { _id: null, min: { $min: "$finalPrice" }, max: { $max: "$finalPrice" } } },
      ]),
    ]);

    return responseReturn(res, 200, {
      products,
      total,
      page,
      parPage,
      priceRange: { min: range?.min ?? 0, max: range?.max ?? 0 },
      category: categoryInfo && { name: categoryInfo.name, slug: categoryInfo.slug },
    });
  };

  // GET /api/home/product/:slug — public : fiche produit + suggestions
  product = async (req, res) => {
    if (!productSlugSchema.safeParse(req.params.slug).success) return responseReturn(res, 404, { error: NOT_FOUND });

    // Produit et vendeurs visibles lus en parallèle, visibilité vérifiée ensuite.
    const [sellerIds, doc] = await Promise.all([
      visibleSellerIds(),
      withRefs(productModel.findOne({ slug: req.params.slug }).select(`${PUBLIC_FIELDS} description`)).lean(),
    ]);
    // Produit inexistant OU vendeur suspendu : même réponse.
    const visible = doc?.sellerId && sellerIds.some((id) => id.equals(doc.sellerId._id));
    if (!visible) return responseReturn(res, 404, { error: NOT_FOUND });

    const product = toPublicProduct(doc);
    const others = { _id: { $ne: product._id } };
    const [related, moreFromShop] = await Promise.all([
      product.category
        ? findPublic({ ...others, sellerId: { $in: sellerIds }, categoryId: product.category._id }, SORT.newest, {
            limit: 8,
          })
        : [],
      findPublic({ ...others, sellerId: product.shop._id }, SORT.newest, { limit: 3 }),
    ]);
    return responseReturn(res, 200, { product, related, moreFromShop });
  };
}

module.exports = new homeController();
