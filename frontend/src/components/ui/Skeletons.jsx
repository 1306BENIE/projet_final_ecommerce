// Squelettes de chargement : la page garde sa forme pendant l'appel à l'API.
// Annoncés une seule fois aux lecteurs d'écran (role="status").

const Block = ({ className }) => <div className={`animate-pulse rounded-md bg-slate-200 ${className}`} />;

export const ProductGridSkeleton = ({ count = 8, columns = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" }) => (
  <div role="status" className={`grid gap-6 ${columns}`}>
    <span className="sr-only">Chargement des produits…</span>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} aria-hidden="true">
        <Block className="aspect-square w-full" />
        <Block className="mt-3 h-4 w-3/4" />
        <Block className="mt-2 h-4 w-1/3" />
      </div>
    ))}
  </div>
);

export const LineSkeleton = ({ lines = 3, label = "Chargement…" }) => (
  <div role="status" className="flex flex-col gap-3">
    <span className="sr-only">{label}</span>
    {Array.from({ length: lines }, (_, i) => (
      <Block key={i} className="h-20 w-full" />
    ))}
  </div>
);

export const DetailsSkeleton = () => (
  <div role="status" className="grid gap-8 md:grid-cols-2">
    <span className="sr-only">Chargement du produit…</span>
    <Block className="aspect-square w-full" />
    <div aria-hidden="true" className="flex flex-col gap-4">
      <Block className="h-8 w-3/4" />
      <Block className="h-6 w-1/3" />
      <Block className="h-24 w-full" />
      <Block className="h-6 w-1/2" />
    </div>
  </div>
);
