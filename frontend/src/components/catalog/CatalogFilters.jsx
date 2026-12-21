import { useSelector } from "react-redux";
import PriceFilter from "./PriceFilter";
import Rating from "../ui/Rating";
import { RATING_OPTIONS } from "../../utils/catalogParams";

const Group = ({ title, children }) => (
  <fieldset className="border-b border-slate-200 py-5 first:pt-0">
    <legend className="mb-3 text-xl font-bold text-slate-700">{title}</legend>
    {children}
  </fieldset>
);

const radioClass = "h-4 w-4 accent-brand";

// Panneau de filtres du catalogue. Chaque changement met à jour l'URL (onChange).
const CatalogFilters = ({ params, priceRange, onChange }) => {
  const { categories, categoriesStatus } = useSelector((state) => state.home);

  return (
    <div>
      <Group title="Catégories">
        <ul className="flex flex-col gap-2">
          <li className="flex items-center gap-2">
            <input
              type="radio"
              id="category-all"
              name="category"
              checked={!params.category}
              onChange={() => onChange({ category: "" })}
              className={radioClass}
            />
            <label htmlFor="category-all" className="cursor-pointer text-slate-600">
              Toutes les catégories
            </label>
          </li>
          {categoriesStatus === "loading" && <li className="text-sm text-slate-500">Chargement…</li>}
          {categoriesStatus === "failed" && <li className="text-sm text-slate-500">Catégories indisponibles</li>}
          {categories.map((category) => (
            <li key={category._id} className="flex items-center gap-2">
              <input
                type="radio"
                id={`category-${category.slug}`}
                name="category"
                checked={params.category === category.slug}
                onChange={() => onChange({ category: category.slug })}
                className={radioClass}
              />
              <label htmlFor={`category-${category.slug}`} className="cursor-pointer text-slate-600">
                {category.name}
              </label>
            </li>
          ))}
        </ul>
      </Group>

      <Group title="Prix">
        <PriceFilter
          key={`${priceRange.min}-${priceRange.max}`}
          range={priceRange}
          minPrice={params.minPrice}
          maxPrice={params.maxPrice}
          onCommit={(minPrice, maxPrice) => onChange({ minPrice, maxPrice })}
        />
      </Group>

      <Group title="Note">
        <ul className="flex flex-col gap-2">
          {RATING_OPTIONS.map((stars) => (
            <li key={stars} className="flex items-center gap-2">
              <input
                type="radio"
                id={`rating-${stars}`}
                name="rating"
                checked={params.rating === stars}
                onChange={() => onChange({ rating: stars })}
                className={radioClass}
              />
              <label htmlFor={`rating-${stars}`} className="flex cursor-pointer items-center gap-2 text-slate-600">
                <Rating value={stars} />
                <span>et plus</span>
              </label>
            </li>
          ))}
          <li className="flex items-center gap-2">
            <input
              type="radio"
              id="rating-all"
              name="rating"
              checked={!params.rating}
              onChange={() => onChange({ rating: "" })}
              className={radioClass}
            />
            <label htmlFor="rating-all" className="cursor-pointer text-slate-600">
              Toutes les notes
            </label>
          </li>
        </ul>
      </Group>
    </div>
  );
};

export default CatalogFilters;
