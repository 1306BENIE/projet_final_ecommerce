import { toMinorUnits } from "./money";

// Mêmes règles que le backend (backend/models/productModel.js) : refuser tôt
// évite un envoi inutile, mais le serveur reste seul juge.
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const PRODUCT_LIMITS = Object.freeze({
  MAX_IMAGES: 6,
  NAME_MAX: 120,
  BRAND_MAX: 60,
  DESCRIPTION_MAX: 5000,
  PRICE_MIN: 1,
  PRICE_MAX: 100_000_000,
  DISCOUNT_MAX: 90,
  STOCK_MAX: 1_000_000,
});

// Renvoie un message d'erreur si le fichier n'est pas une image acceptée, sinon null.
export const imageFileError = (file) => {
  if (!IMAGE_TYPES.includes(file.type)) return "Format d'image non accepté (JPEG, PNG, WebP ou GIF)";
  if (file.size > MAX_IMAGE_SIZE) return `« ${file.name} » est trop volumineuse (5 Mo maximum)`;
  return null;
};

export const EMPTY_PRODUCT_FORM = {
  name: "",
  brand: "",
  category: null, // { _id, name }
  stock: "",
  price: "",
  discount: "",
  description: "",
};

const isWholeNumber = (value) => /^\d+$/.test(String(value).trim());

// Vérifie le formulaire et le convertit au format attendu par l'API.
// Renvoie { error } ou { fields }.
export const toProductPayload = (form) => {
  const L = PRODUCT_LIMITS;
  const name = form.name.trim();
  const brand = form.brand.trim();
  const description = form.description.trim();

  if (name.length < 2) return { error: "Le nom doit contenir au moins 2 caractères" };
  if (name.length > L.NAME_MAX) return { error: `Le nom : ${L.NAME_MAX} caractères maximum` };
  if (!brand) return { error: "La marque est obligatoire" };
  if (!form.category) return { error: "Choisissez une catégorie" };

  if (!isWholeNumber(form.stock)) return { error: "Le stock doit être un nombre entier (0 ou plus)" };
  const stock = Number(form.stock);
  if (stock > L.STOCK_MAX) return { error: "Stock trop élevé" };

  const price = toMinorUnits(form.price);
  if (price === null || price < L.PRICE_MIN) return { error: "Prix invalide (exemple : 129,90)" };
  if (price > L.PRICE_MAX) return { error: "Prix trop élevé" };

  const discountText = String(form.discount).trim() || "0";
  if (!isWholeNumber(discountText) || Number(discountText) > L.DISCOUNT_MAX) {
    return { error: `La remise doit être un entier entre 0 et ${L.DISCOUNT_MAX} %` };
  }

  if (!description) return { error: "La description est obligatoire" };

  return {
    fields: {
      name,
      brand,
      categoryId: form.category._id,
      description,
      price,
      discount: Number(discountText),
      stock,
    },
  };
};
