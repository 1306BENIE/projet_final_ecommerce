import React, { useEffect, useId, useRef, useState } from "react";

const PRODUCT_LABELS = {
  placeholder: "-- Choisir un produit --",
  search: "Rechercher un produit",
  searchHint: "Rechercher par nom ou marque…",
  list: "Produits",
  none: "Aucun produit disponible",
  noMatch: "Aucun produit ne correspond à",
  error: "Impossible de charger les produits",
};

// Sélecteur avec recherche côté serveur, pour un produit par défaut ; `labels`
// l'adapte à une autre liste (catégories). Clavier selon le modèle « combobox »
// du W3C (WAI-ARIA APG) : le focus reste dans la recherche, les flèches
// parcourent la liste (aria-activedescendant), Entrée choisit sans soumettre le
// formulaire, Échap ferme ; le focus revient ensuite sur le bouton.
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
  const autoId = useId();
  const listId = `${id || autoId}-list`;
  const optionId = (index) => `${listId}-${index}`;
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const searchRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState([]);
  const [highlighted, setHighlighted] = useState(-1); // option active au clavier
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
        setHighlighted(-1);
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

  // À l'ouverture : focus sur la recherche. Clic en dehors : fermeture de la
  // liste seulement (pas de la fenêtre qui la contient).
  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const container = containerRef.current;
    const onPointerDown = (e) => {
      if (!container?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  // L'option active au clavier reste visible dans la liste qui défile.
  useEffect(() => {
    if (highlighted < 0) return;
    document.getElementById(`${listId}-${highlighted}`)?.scrollIntoView({ block: "nearest" });
  }, [highlighted, listId]);

  const close = () => {
    setOpen(false);
    setSearch("");
    setHighlighted(-1);
    buttonRef.current?.focus();
  };

  const choose = (product) => {
    onChange({ _id: product._id, name: product.name });
    close();
  };

  // Les options affichées ne correspondent à la recherche qu'une fois chargées.
  const ready = status === "idle" && options.length > 0;

  const onSearchKeyDown = (e) => {
    const count = options.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!ready) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setHighlighted((i) => (i < 0 ? (step === 1 ? 0 : count - 1) : (i + step + count) % count));
    } else if (e.key === "Enter") {
      e.preventDefault(); // ne soumet pas le formulaire qui contient le sélecteur
      if (!ready) return;
      const pick = options[highlighted] ?? (count === 1 ? options[0] : null);
      if (pick) choose(pick);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // ferme la liste, pas la fenêtre qui la contient
      close();
    }
  };

  const dark = tone === "dark";

  const renderMessage = () => {
    if (status === "error") {
      return (
        <div className="px-4 py-3" role="alert">
          <p className="mb-1">{error || labels.error}</p>
          <button type="button" className="underline font-semibold" onClick={() => setRetryKey((k) => k + 1)}>
            Réessayer
          </button>
        </div>
      );
    }
    if (options.length > 0) return null;
    return (
      <p className="px-4 py-3" role="status">
        {status === "loading"
          ? "Chargement…"
          : search.trim()
            ? `${labels.noMatch} « ${search.trim()} »`
            : labels.none}
      </p>
    );
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-describedby={describedBy}
        onClick={() => setOpen((current) => !current)}
        className={`w-full text-left px-4 py-2 outline-none rounded-md border disabled:opacity-60 ${
          dark
            ? "bg-[#6a5fdf] border-slate-700 text-white focus:border-indigo-300"
            : "bg-white border-slate-300 text-[#1f2937] focus:border-[#6a5fdf] focus:ring-2 focus:ring-[#6a5fdf]/30"
        }`}
      >
        {value?.name || labels.placeholder}
      </button>

      {open && (
        <div
          className={`absolute top-[101%] left-0 z-20 w-full rounded-md shadow-lg ${
            dark ? "bg-[#475569] text-white" : "bg-white text-[#1f2937] border border-slate-300"
          }`}
        >
          <div className="p-2">
            <input
              ref={searchRef}
              role="combobox"
              aria-label={labels.search}
              aria-expanded={ready}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={ready && highlighted >= 0 ? optionId(highlighted) : undefined}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={onSearchKeyDown}
              className="px-3 py-1 w-full outline-none bg-transparent border border-slate-400 rounded-md focus:border-indigo-400"
              type="text"
              autoComplete="off"
              placeholder={labels.searchHint}
            />
          </div>
          {renderMessage()}
          <ul
            id={listId}
            role="listbox"
            aria-label={labels.list}
            className={`max-h-[220px] overflow-y-auto ${options.length > 0 && status !== "error" ? "pb-2" : "hidden"}`}
          >
            {status !== "error" &&
              options.map((product, i) => {
                const selected = value?._id === product._id;
                const current = i === highlighted;
                return (
                  // Pas de bouton dans une option : le clavier passe par la recherche.
                  <li
                    key={product._id}
                    id={optionId(i)}
                    role="option"
                    aria-selected={selected}
                    onClick={() => choose(product)}
                    onMouseEnter={() => setHighlighted(i)}
                    className={`cursor-pointer px-4 py-2 ${
                      current ? "bg-indigo-600 text-white outline outline-2 -outline-offset-2 outline-white/70" : ""
                    } ${selected && !current ? "font-semibold underline underline-offset-2" : ""}`}
                  >
                    <span className="block">{product.name}</span>
                    {product.hint && <span className="block text-xs opacity-80">{product.hint}</span>}
                  </li>
                );
              })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ProductPicker;
