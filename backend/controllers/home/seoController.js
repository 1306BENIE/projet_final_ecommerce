const categoryModel = require("../../models/categoryModel");
const productModel = require("../../models/productModel");
const { visibleSellerIds } = require("../../services/storefront");
const { shopUrl } = require("../../utiles/shopConfig");

// Un sitemap contient au plus 50 000 adresses (protocole sitemaps.org).
const MAX_PRODUCTS = 45_000;

const XML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&apos;", '"': "&quot;" };
const escapeXml = (value) => value.replace(/[&<>'"]/g, (c) => XML_ESCAPES[c]);

const entry = (loc, lastmod) =>
  `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ""}</url>`;

class seoController {
  // GET /api/sitemap.xml — public : pages de la boutique à indexer par les
  // moteurs de recherche (accueil, catalogue, catégories, produits visibles).
  // Adresses construites avec SHOP_URL : en production, l'adresse publique.
  sitemap = async (req, res) => {
    const base = shopUrl();
    const [categories, products] = await Promise.all([
      categoryModel.find().select("slug updatedAt").lean(),
      productModel
        .find({ sellerId: { $in: await visibleSellerIds() } })
        .select("slug updatedAt")
        .sort({ updatedAt: -1, _id: -1 })
        .limit(MAX_PRODUCTS)
        .lean(),
    ]);

    const urls = [
      entry(`${base}/`),
      entry(`${base}/shop`),
      ...categories.map((c) => entry(`${base}/shop?category=${encodeURIComponent(c.slug)}`, c.updatedAt)),
      ...products.map((p) => entry(`${base}/product/${encodeURIComponent(p.slug)}`, p.updatedAt)),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;

    res.set("Cache-Control", "public, max-age=3600");
    res.type("application/xml").send(xml);
  };
}

module.exports = new seoController();
