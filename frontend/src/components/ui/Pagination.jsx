import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from "react-icons/md";

// Numéros de pages autour de la page courante (5 au maximum).
const pageWindow = (page, totalPages, size = 5) => {
  const start = Math.max(1, Math.min(page - Math.floor(size / 2), totalPages - size + 1));
  return Array.from({ length: Math.min(size, totalPages) }, (_, i) => start + i);
};

const base = "flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-sm font-semibold";

const Pagination = ({ page, total, perPage, onChange }) => {
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex justify-center">
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
            aria-label="Page précédente"
            className={`${base} bg-slate-200 text-slate-700 hover:bg-slate-300 disabled:opacity-40`}
          >
            <MdKeyboardDoubleArrowLeft aria-hidden="true" />
          </button>
        </li>
        {pageWindow(page, totalPages).map((n) => (
          <li key={n}>
            <button
              type="button"
              onClick={() => onChange(n)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`}
              className={`${base} ${
                n === page ? "bg-brand text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-brand-light"
              }`}
            >
              {n}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => onChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Page suivante"
            className={`${base} bg-slate-200 text-slate-700 hover:bg-slate-300 disabled:opacity-40`}
          >
            <MdKeyboardDoubleArrowRight aria-hidden="true" />
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Pagination;
