import Rating from "../ui/Rating";

const decimal = (value) => value.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Note moyenne et répartition des notes (5 → 1 étoile).
const ReviewSummary = ({ summary }) => {
  const { average, count, distribution } = summary;
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
      <div className="flex flex-col items-start gap-1">
        <p className="text-slate-600">
          <span className="text-5xl font-bold text-slate-800">{decimal(average)}</span>
          <span className="text-2xl font-semibold"> / 5</span>
        </p>
        <Rating value={average} className="text-2xl" />
        <p className="text-sm text-slate-600">{count} avis</p>
      </div>

      <ul className="flex w-full max-w-sm flex-col gap-2" aria-label="Répartition des notes">
        {distribution.map(({ rating, count: n }) => {
          const percent = count ? Math.round((100 * n) / count) : 0;
          return (
            <li key={rating} className="flex items-center gap-3 text-sm text-slate-600">
              <span className="w-16 shrink-0">
                {rating} étoile{rating > 1 ? "s" : ""}
              </span>
              <span aria-hidden="true" className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
              </span>
              <span className="w-10 shrink-0 text-right">
                {n}
                <span className="sr-only"> avis ({percent} %)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ReviewSummary;
