const productModel = require("../models/productModel");

// Nombre de produits rattachés à une catégorie : une catégorie utilisée ne
// doit pas pouvoir être supprimée (sinon des produits deviennent orphelins).
const countProductsInCategory = (categoryId) => productModel.countDocuments({ categoryId });

module.exports = { countProductsInCategory };
