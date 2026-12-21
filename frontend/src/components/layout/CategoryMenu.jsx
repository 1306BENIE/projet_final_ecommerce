import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { FaList } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";

// Menu déroulant « Toutes les catégories » de l'en-tête.
// Se ferme au clic à l'extérieur, avec Échap, et quand on choisit une catégorie.
const CategoryMenu = () => {
  const { categories, categoriesStatus } = useSelector((state) => state.home);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={listId}
        className="flex h-12 w-full items-center justify-between gap-3 bg-brand px-5 font-bold text-white hover:bg-brand-dark"
      >
        <span className="flex items-center gap-3">
          <FaList aria-hidden="true" />
          Toutes les catégories
        </span>
        <IoIosArrowDown aria-hidden="true" className={`transition ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        id={listId}
        hidden={!open}
        className="absolute z-30 max-h-[400px] w-full overflow-y-auto border border-t-0 border-slate-200 bg-brand-light shadow-lg"
      >
        <ul className="py-2 text-slate-700">
          {categoriesStatus === "loading" && <li className="px-6 py-2 text-sm">Chargement…</li>}
          {categoriesStatus === "failed" && <li className="px-6 py-2 text-sm">Catégories indisponibles</li>}
          {categoriesStatus === "succeeded" && categories.length === 0 && (
            <li className="px-6 py-2 text-sm">Aucune catégorie pour le moment</li>
          )}
          {categories.map((category) => (
            <li key={category._id}>
              <Link
                to={`/shop?category=${category.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-6 py-2 text-sm font-medium hover:bg-white/70"
              >
                <img src={category.image} alt="" className="h-8 w-8 rounded-full object-cover" loading="lazy" />
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CategoryMenu;
