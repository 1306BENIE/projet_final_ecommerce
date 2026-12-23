import { formatMoney } from "../../utils/money";

// Prix payé (calculé par le serveur) et, en cas de remise, prix d'origine barré.
const Price = ({ product, size = "base" }) => {
  const big = size === "lg";
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold text-slate-800 ${big ? "text-3xl" : "text-base"}`}>
        {formatMoney(product.finalPrice)}
      </span>
      {product.discount > 0 && (
        <>
          <span className="sr-only">au lieu de</span>
          <del className={`text-slate-500 ${big ? "text-lg" : "text-sm"}`}>{formatMoney(product.price)}</del>
          {big && <span className="rounded bg-red-600 px-2 py-0.5 text-sm font-semibold text-white">-{product.discount} %</span>}
        </>
      )}
    </span>
  );
};

export default Price;
