import React from "react";

const inputClass =
  "px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]";

// Barre de liste : nombre d'éléments par page + recherche.
// label : nom des éléments listés, pour les libellés accessibles ("produits", "commandes"...).
const Search = ({ setParPage, setSearchValue, searchValue, parPage, label = "éléments" }) => {
  return (
    <div className="flex justify-between items-center gap-3">
      <select
        aria-label={`Nombre de ${label} par page`}
        value={parPage}
        onChange={(e) => setParPage(parseInt(e.target.value, 10))}
        className={inputClass}
      >
        <option value="5">5</option>
        <option value="10">10</option>
        <option value="15">15</option>
        <option value="20">20</option>
      </select>
      <input
        aria-label={`Rechercher des ${label}`}
        onChange={(e) => setSearchValue(e.target.value)}
        value={searchValue}
        className={inputClass}
        type="text"
        placeholder="Recherche"
      />
    </div>
  );
};

export default Search;
