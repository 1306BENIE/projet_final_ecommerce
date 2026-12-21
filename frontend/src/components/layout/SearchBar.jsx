import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { FiSearch } from "react-icons/fi";

// Recherche de l'en-tête → /shop?category=…&q=…
// Champs pré-remplis depuis l'URL : le parent change la `key` quand l'URL du
// catalogue change, ce qui les remet à jour (bouton « retour » compris).
// La catégorie est contrôlée : sa valeur reste juste même si la liste des
// catégories arrive après l'affichage.
const SearchBar = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { categories } = useSelector((state) => state.home);
  const [category, setCategory] = useState(searchParams.get("category") || "");

  const onSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    const q = String(form.get("q") || "").trim();
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    const query = params.toString();
    navigate(query ? `/shop?${query}` : "/shop");
  };

  return (
    <form role="search" onSubmit={onSubmit} className="flex h-12 w-full border border-slate-300">
      <label htmlFor="search-category" className="sr-only">
        Catégorie
      </label>
      <select
        id="search-category"
        name="category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="hidden w-44 border-r border-slate-300 bg-transparent px-2 font-semibold text-slate-600 outline-none md:block"
      >
        <option value="">Toutes catégories</option>
        {categories.map((c) => (
          <option key={c._id} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <label htmlFor="search-q" className="sr-only">
        Rechercher un produit
      </label>
      <input
        id="search-q"
        name="q"
        type="search"
        maxLength={100}
        defaultValue={searchParams.get("q") || ""}
        placeholder="Que recherchez-vous ?"
        className="min-w-0 flex-1 bg-transparent px-3 text-slate-700 outline-none"
      />
      <button type="submit" className="flex items-center gap-2 bg-brand px-5 font-semibold uppercase text-white hover:bg-brand-dark">
        <FiSearch aria-hidden="true" />
        {/* Texte visible à partir de sm, lu par les lecteurs d'écran sur mobile. */}
        <span className="sr-only sm:not-sr-only">Rechercher</span>
      </button>
    </form>
  );
};

export default SearchBar;
