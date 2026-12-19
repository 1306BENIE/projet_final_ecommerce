// Nombre de produits rattachés à une catégorie : une catégorie utilisée ne
// doit pas pouvoir être supprimée (sinon des produits deviennent orphelins).
//
// PHASE 2 (produits) : remplacer le corps par
//   return productModel.countDocuments({ categoryId });
// et activer le test correspondant dans tests/category.test.js.
// eslint-disable-next-line no-unused-vars
const countProductsInCategory = async (categoryId) => 0;

module.exports = { countProductsInCategory };
