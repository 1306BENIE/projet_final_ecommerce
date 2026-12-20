import React from "react";
import CategorySelect from "../components/CategorySelect";
import { CURRENCY } from "../../utils/money";
import { PRODUCT_LIMITS } from "../../utils/productRules";

const inputClass =
  "px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6] placeholder:text-[#c5c7cf]";

// Champs communs aux écrans d'ajout et de modification d'un produit.
const ProductFields = ({ form, setForm, disabled = false }) => {
  const update = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  return (
    <fieldset disabled={disabled} className="text-[#d0d2d6]">
      <div className="flex flex-col mb-3 md:flex-row gap-4 w-full">
        <div className="flex flex-col w-full gap-1">
          <label htmlFor="name">Nom du produit</label>
          <input
            className={inputClass}
            onChange={update}
            value={form.name}
            type="text"
            id="name"
            name="name"
            maxLength={PRODUCT_LIMITS.NAME_MAX}
            placeholder="Nom du produit"
          />
        </div>
        <div className="flex flex-col w-full gap-1">
          <label htmlFor="brand">Marque</label>
          <input
            className={inputClass}
            onChange={update}
            value={form.brand}
            type="text"
            id="brand"
            name="brand"
            maxLength={PRODUCT_LIMITS.BRAND_MAX}
            placeholder="Marque"
          />
        </div>
      </div>

      <div className="flex flex-col mb-3 md:flex-row gap-4 w-full">
        <div className="flex flex-col w-full gap-1">
          <label htmlFor="category">Catégorie</label>
          <CategorySelect
            id="category"
            value={form.category}
            disabled={disabled}
            onChange={(category) => setForm((current) => ({ ...current, category }))}
          />
        </div>
        <div className="flex flex-col w-full gap-1">
          <label htmlFor="stock">Stock</label>
          <input
            className={inputClass}
            onChange={update}
            value={form.stock}
            type="text"
            inputMode="numeric"
            id="stock"
            name="stock"
            placeholder="Quantité disponible"
          />
        </div>
      </div>

      <div className="flex flex-col mb-3 md:flex-row gap-4 w-full">
        <div className="flex flex-col w-full gap-1">
          <label htmlFor="price">Prix ({CURRENCY})</label>
          <input
            className={inputClass}
            onChange={update}
            value={form.price}
            type="text"
            inputMode="decimal"
            id="price"
            name="price"
            placeholder="Exemple : 129,90"
          />
        </div>
        <div className="flex flex-col w-full gap-1">
          <label htmlFor="discount">Remise (%)</label>
          <input
            className={inputClass}
            onChange={update}
            value={form.discount}
            type="text"
            inputMode="numeric"
            id="discount"
            name="discount"
            placeholder={`0 à ${PRODUCT_LIMITS.DISCOUNT_MAX} (laisser vide si aucune)`}
          />
        </div>
      </div>

      <div className="flex flex-col w-full gap-1 mb-5">
        <label htmlFor="description">Description</label>
        <textarea
          className={inputClass}
          onChange={update}
          value={form.description}
          id="description"
          name="description"
          maxLength={PRODUCT_LIMITS.DESCRIPTION_MAX}
          placeholder="Description du produit"
          rows="4"
        />
        <span className="text-xs self-end">
          {form.description.length} / {PRODUCT_LIMITS.DESCRIPTION_MAX}
        </span>
      </div>
    </fieldset>
  );
};

export default ProductFields;
