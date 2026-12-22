// Règles de prix partagées (produit, vitrine, futur panier). Tous les montants
// sont des unités mineures entières (centimes) : jamais de nombre à virgule.

// Prix après remise, arrondi à l'unité mineure : 12990 à -10 % → 11691.
// Même formule que le dashboard (dashboard/src/utils/money.js).
const discountedPrice = (price, discount = 0) => Math.round((price * (100 - discount)) / 100);

// Commission de la plateforme sur un montant, arrondie à l'unité mineure :
// 12990 à 10 % → 1299. Le taux peut avoir des décimales (7,5 %).
const commissionOn = (amount, percent) => Math.round((amount * percent) / 100);

module.exports = { discountedPrice, commissionOn };
