const { Types } = require("mongoose");
const reviewModel = require("../models/reviewModel");
const productModel = require("../models/productModel");
const orderModel = require("../models/orderModel");

const oid = (id) => new Types.ObjectId(String(id));

// Achat vérifié : le client a une commande PAYÉE qui contient ce produit.
// (Une commande en attente ou annulée ne compte pas.)
const hasPurchased = (customerId, productId) =>
  orderModel.exists({ customerId, status: "paid", "shops.items.productId": productId });

// Répartition des notes d'un produit : { average, count, distribution: [{ rating: 5, count }, ... { rating: 1 }] }.
const reviewSummary = async (productId) => {
  const groups = await reviewModel.aggregate([
    { $match: { productId: oid(productId) } },
    { $group: { _id: "$rating", count: { $sum: 1 } } },
  ]);
  const byRating = Object.fromEntries(groups.map((g) => [g._id, g.count]));
  const distribution = [5, 4, 3, 2, 1].map((rating) => ({ rating, count: byRating[rating] ?? 0 }));
  const count = distribution.reduce((total, d) => total + d.count, 0);
  const sum = distribution.reduce((total, d) => total + d.rating * d.count, 0);
  // Arrondi au dixième, calculé en entiers pour éviter les surprises des nombres à virgule.
  const average = count ? Math.round((sum * 10) / count) / 10 : 0;
  return { average, count, distribution };
};

// Recalcule la moyenne et le nombre d'avis stockés sur le produit (tri et
// filtre « mieux notés » de la vitrine). Appelé après chaque changement d'avis.
const refreshProductRating = async (productId) => {
  const summary = await reviewSummary(productId);
  await productModel.updateOne({ _id: productId }, { $set: { rating: summary.average, reviewCount: summary.count } });
  return summary;
};

// Forme publique d'un avis : ni identifiant du client, ni email.
const toPublicReview = (review) => ({
  _id: review._id,
  authorName: review.authorName,
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
});

module.exports = { hasPurchased, reviewSummary, refreshProductRating, toPublicReview };
