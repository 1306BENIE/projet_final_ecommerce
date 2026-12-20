import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { fetchCategoryOptions } from "../../store/Reducers/categoryReducer";

// Sélecteur de catégorie avec recherche côté serveur (20 résultats maximum) :
// reste utilisable avec des centaines de catégories.
// value : { _id, name } ou null ; onChange reçoit { _id, name }.
const CategorySelect = ({ id, value, onChange, disabled = false }) => {
  const dispatch = useDispatch();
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
        const data = await dispatch(fetchCategoryOptions(search.trim())).unwrap();
        if (!active) return;
        setOptions(data.categorys);
        setStatus("idle");
      } catch (err) {
        if (!active) return;
        setError(err?.error || "Impossible de charger les catégories");
        setStatus("error");
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [dispatch, open, search, retryKey]);

  // À l'ouverture : focus sur la recherche. Clic en dehors ou Échap : fermeture.
  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const onPointerDown = (e) => {
      if (!containerRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const choose = (category) => {
    onChange({ _id: category._id, name: category.name });
    setOpen(false);
    setSearch("");
  };

  const renderOptions = () => {
    if (status === "error") {
      return (
        <li className="px-4 py-3">
          <p className="mb-1">{error}</p>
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
          {search.trim() ? `Aucune catégorie ne correspond à « ${search.trim()} »` : "Aucune catégorie disponible"}
        </li>
      );
    }
    return options.map((category) => (
      <li key={category._id} role="option" aria-selected={value?._id === category._id}>
        <button
          type="button"
          onClick={() => choose(category)}
          className={`w-full text-left px-4 py-2 hover:bg-indigo-500 hover:text-white ${
            value?._id === category._id ? "bg-indigo-500 text-white" : ""
          }`}
        >
          {category.name}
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
        onClick={() => setOpen((current) => !current)}
        className="w-full text-left px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6] disabled:opacity-60"
      >
        {value?.name || "-- Choisir une catégorie --"}
      </button>

      {open && (
        <div className="absolute top-[101%] left-0 z-20 w-full bg-[#475569] rounded-md shadow-lg text-[#d0d2d6]">
          <div className="p-2">
            <input
              ref={searchRef}
              aria-label="Rechercher une catégorie"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-1 w-full focus:border-indigo-500 outline-none bg-transparent border border-slate-500 rounded-md"
              type="text"
              placeholder="Rechercher…"
            />
          </div>
          <ul role="listbox" aria-label="Catégories" className="max-h-[200px] overflow-y-auto pb-2">
            {renderOptions()}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CategorySelect;
