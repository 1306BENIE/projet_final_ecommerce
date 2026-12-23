import React, { useEffect, useRef, useState } from "react";

const PRODUCT_LABELS = {
  placeholder: "-- Choisir un produit --",
  search: "Rechercher un produit",
  searchHint: "Rechercher par nom ou marque…",
  list: "Produits",
  none: "Aucun produit disponible",
  noMatch: "Aucun produit ne correspond à",
  error: "Impossible de charger les produits",
};

// Sélecteur avec recherche côté serveur (même comportement que CategorySelect),
// pour un produit par défaut ; `labels` l'adapte à une autre liste (catégories).
// loadOptions(search) renvoie une promesse de [{ _id, name, hint }] ;
// value : { _id, name } ou null.
// tone : "dark" sur fond violet du dashboard, "light" dans une fenêtre blanche.
const ProductPicker = ({
  id,
  value,
  onChange,
  loadOptions,
  disabled = false,
  tone = "dark",
  describedBy,
  labels: customLabels,
}) => {
  const labels = { ...PRODUCT_LABELS, ...customLabels };
  const containerRef = useRef(null);
  const searchRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | loading | error
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  // Recherche 300 ms après la dernière frappe ; une réponse dépassée est ignorée.
  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      setStatus("loading");
      try {
        const found = await loadOptions(search.trim());
        if (!active) return;
        setOptions(found);
        setStatus("idle");
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.error || "");
        setStatus("error");
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, search, retryKey, loadOptions]);

  // À l'ouverture : focus sur la recherche. Clic en dehors ou Échap : fermeture
  // de la liste seulement (pas de la fenêtre qui la contient).
  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const container = containerRef.current;
    const onPointerDown = (e) => {
      if (!container?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation(); // n'atteint pas l'écouteur de la fenêtre (document)
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    container?.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      container?.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const choose = (product) => {
    onChange({ _id: product._id, name: product.name });
    setOpen(false);
    setSearch("");
  };

  const dark = tone === "dark";

  const renderOptions = () => {
    if (status === "error") {
      return (
        <li className="px-4 py-3">
          <p className="mb-1">{error || labels.error}</p>
          <button type="button" className="underline font-semibold" onClick={() => setRetryKey((k) => k + 1)}>
            Réessayer
          </button>
        </li>
      );
    }
    if (status === "loading" && options.length === 0) return <li className="px-4 py-3">Chargement…</li>;
    if (options.length === 0) {
      return (
        <li className="px-4 py-3">
          {search.trim() ? `${labels.noMatch} « ${search.trim()} »` : labels.none}
        </li>
      );
    }
    return options.map((product) => (
      <li key={product._id} role="option" aria-selected={value?._id === product._id}>
        <button
          type="button"
          onClick={() => choose(product)}
          className={`w-full text-left px-4 py-2 hover:bg-indigo-500 hover:text-white ${
            value?._id === product._id ? "bg-indigo-500 text-white" : ""
          }`}
        >
          <span className="block">{product.name}</span>
          {product.hint && <span className="block text-xs opacity-80">{product.hint}</span>}
        </button>
      </li>
    ));
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-describedby={describedBy}
        onClick={() => setOpen((current) => !current)}
        className={`w-full text-left px-4 py-2 outline-none rounded-md border disabled:opacity-60 ${
          dark
            ? "bg-[#6a5fdf] border-slate-700 text-[#d0d2d6] focus:border-indigo-300"
            : "bg-white border-slate-300 text-[#1f2937] focus:border-[#6a5fdf] focus:ring-2 focus:ring-[#6a5fdf]/30"
        }`}
      >
        {value?.name || labels.placeholder}
      </button>

      {open && (
        <div
          className={`absolute top-[101%] left-0 z-20 w-full rounded-md shadow-lg ${
            dark ? "bg-[#475569] text-[#d0d2d6]" : "bg-white text-[#1f2937] border border-slate-300"
          }`}
        >
          <div className="p-2">
            <input
              ref={searchRef}
              aria-label={labels.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-1 w-full outline-none bg-transparent border border-slate-400 rounded-md focus:border-indigo-400"
              type="text"
              placeholder={labels.searchHint}
            />
          </div>
          <ul role="listbox" aria-label={labels.list} className="max-h-[220px] overflow-y-auto pb-2">
            {renderOptions()}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ProductPicker;
