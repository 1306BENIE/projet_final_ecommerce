import React from "react";
import Products from "./Products";

// Même liste que « Mes produits », filtrée côté serveur sur les produits en promotion.
const DiscountProducts = () => <Products discounted />;

export default DiscountProducts;
