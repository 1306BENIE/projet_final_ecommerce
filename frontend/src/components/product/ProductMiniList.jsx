import { useState } from "react";
import { Link } from "react-router-dom";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import ProductImage from "./ProductImage";
import Price from "../ui/Price";

const PAGE_SIZE = 3;

// Colonne « Nouveautés / Mieux notés / En promotion » : 3 produits par page,
// flèches pour passer à la page suivante.
const ProductMiniList = ({ title, products }) => {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(products.length / PAGE_SIZE);
  const visible = products.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <section aria-label={title}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-700">{title}</h2>
        {pages > 1 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 0}
              aria-label={`${title} : produits précédents`}
              className="flex h-8 w-8 items-center justify-center rounded bg-slate-200 text-slate-700 hover:bg-brand hover:text-white disabled:opacity-40 disabled:hover:bg-slate-200 disabled:hover:text-slate-700"
            >
              <IoIosArrowBack aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pages - 1}
              aria-label={`${title} : produits suivants`}
              className="flex h-8 w-8 items-center justify-center rounded bg-slate-200 text-slate-700 hover:bg-brand hover:text-white disabled:opacity-40 disabled:hover:bg-slate-200 disabled:hover:text-slate-700"
            >
              <IoIosArrowForward aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {visible.map((product) => (
          <li key={product._id}>
            <Link to={`/product/${product.slug}`} className="group flex items-center gap-3">
              <ProductImage image={product.images[0]} alt={product.name} width={160} className="h-24 w-24 shrink-0 rounded-md" />
              <div className="flex flex-col gap-1">
                <span className="line-clamp-2 text-slate-700 group-hover:text-brand">{product.name}</span>
                <Price product={product} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ProductMiniList;
