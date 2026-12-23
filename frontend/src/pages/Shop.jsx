import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { BsFillGridFill } from "react-icons/bs";
import { FaThList } from "react-icons/fa";
import { FiFilter } from "react-icons/fi";
import { query_products } from "../store/catalogSlice";
import { get_categories } from "../store/homeSlice";
import {
  PER_PAGE,
  SORT_OPTIONS,
  hasActiveFilters,
  readCatalogParams,
  toApiParams,
  withParams,
} from "../utils/catalogParams";
import useDocumentTitle from "../hooks/useDocumentTitle";
import PageBanner from "../components/ui/PageBanner";
import CatalogFilters from "../components/catalog/CatalogFilters";
import ProductCard from "../components/product/ProductCard";
import Pagination from "../components/ui/Pagination";
import { ProductGridSkeleton } from "../components/ui/Skeletons";
import { EmptyMessage, ErrorMessage } from "../components/ui/StatusMessage";

const toggleClass = (active) =>
  `rounded p-2 text-slate-600 hover:bg-slate-200 ${active ? "bg-slate-200 text-slate-800" : ""}`;

// Catalogue : remplace les pages « boutique », « catégorie » et « recherche »
// de la référence. Tous les filtres vivent dans l'URL.
const Shop = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString();
  const params = useMemo(() => readCatalogParams(new URLSearchParams(queryKey)), [queryKey]);
  const { products, total, priceRange, category, status, error } = useSelector((state) => state.catalog);
  const categories = useSelector((state) => state.home.categories);
  const [layout, setLayout] = useState("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef(null);

  const load = useCallback(() => dispatch(query_products(toApiParams(params))), [dispatch, params]);
  useEffect(() => {
    load();
  }, [load]);

  const categoryName =
    categories.find((c) => c.slug === params.category)?.name ||
    (category?.slug === params.category ? category.name : "");
  const title = params.q ? `Résultats pour « ${params.q} »` : categoryName || "Boutique";
  // Adresse canonique : la catégorie seule (tri, prix et pages ne créent pas
  // de nouvelles pages pour les moteurs de recherche) ; une recherche n'est pas indexée.
  useDocumentTitle(title, {
    path: params.category ? `/shop?category=${params.category}` : "/shop",
    description: categoryName
      ? `${categoryName} : comparez les prix et les avis des boutiques locales sur Easy Shop.`
      : "Tous les produits des boutiques locales : filtrez par catégorie, prix et note.",
    noindex: Boolean(params.q),
  });

  // Forme fonctionnelle : part toujours de l'URL du moment (le curseur de prix
  // applique son filtre avec un léger délai).
  const update = (changes, options) => setSearchParams((current) => withParams(current, changes, options));
  const goToPage = (page) => {
    update({ page: page > 1 ? page : "" }, { keepPage: true });
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const clearFilters = () => setSearchParams(params.sort === "newest" ? {} : { sort: params.sort });

  const loading = status === "idle" || status === "loading";
  const filtered = hasActiveFilters(params);

  return (
    <>
      <PageBanner title={title} crumbs={[{ label: "Boutique", to: "/shop" }, ...(categoryName ? [{ label: categoryName }] : [])]} />

      <div className="page mt-10 flex flex-col gap-8 md:flex-row">
        <div className="md:w-64 md:shrink-0 lg:w-72">
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls="filtres"
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-md bg-brand py-2 font-semibold text-white md:hidden"
          >
            <FiFilter aria-hidden="true" />
            {filtersOpen ? "Masquer les filtres" : "Filtrer les produits"}
          </button>
          <aside id="filtres" aria-label="Filtres" className={`${filtersOpen ? "block" : "hidden"} md:block`}>
            <CatalogFilters params={params} priceRange={priceRange} onChange={update} />
            {filtered && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 w-full rounded-md border border-slate-300 py-2 font-semibold text-slate-600 hover:bg-slate-100"
              >
                Effacer les filtres
              </button>
            )}
          </aside>
        </div>

        <div ref={resultsRef} className="min-w-0 flex-1 scroll-mt-4">
          {/* Titre de section pour les cartes produit (h3) : ordre des titres respecté. */}
          <h2 className="sr-only">Résultats</h2>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 px-4 py-3">
            <p className="font-medium text-slate-600" aria-live="polite">
              {loading && "Recherche…"}
              {status === "succeeded" && `${total} produit${total > 1 ? "s" : ""}`}
            </p>
            <div className="flex items-center gap-3">
              <label htmlFor="sort" className="sr-only">
                Trier par
              </label>
              <select
                id="sort"
                value={params.sort}
                onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
                className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-600 outline-none focus:border-brand"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <div className="hidden gap-1 sm:flex">
                <button type="button" onClick={() => setLayout("grid")} aria-pressed={layout === "grid"} aria-label="Affichage en grille" className={toggleClass(layout === "grid")}>
                  <BsFillGridFill aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setLayout("list")} aria-pressed={layout === "list"} aria-label="Affichage en liste" className={toggleClass(layout === "list")}>
                  <FaThList aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {loading && <ProductGridSkeleton count={6} columns="grid-cols-2 lg:grid-cols-3" />}
          {status === "failed" && (
            <ErrorMessage
              message={error}
              onRetry={() => {
                dispatch(get_categories()); // sans effet si elles sont déjà chargées
                load();
              }}
            />
          )}
          {status === "succeeded" && products.length === 0 && (
            <EmptyMessage>
              {total > 0 ? (
                // Page au-delà de la dernière (lien ancien ou URL modifiée à la main).
                <>
                  <p className="mb-3">Cette page n&apos;existe plus.</p>
                  <button type="button" onClick={() => goToPage(1)} className="font-semibold text-brand underline">
                    Revenir à la première page
                  </button>
                </>
              ) : filtered ? (
                <>
                  <p className="mb-3">Aucun produit ne correspond à vos critères.</p>
                  <button type="button" onClick={clearFilters} className="font-semibold text-brand underline">
                    Effacer les filtres
                  </button>
                </>
              ) : (
                "Aucun produit pour le moment."
              )}
            </EmptyMessage>
          )}
          {status === "succeeded" && products.length > 0 && (
            <>
              <ul className={`grid gap-4 sm:gap-6 ${layout === "grid" ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
                {products.map((product) => (
                  <li key={product._id}>
                    <ProductCard product={product} layout={layout} />
                  </li>
                ))}
              </ul>
              <div className="mt-10">
                <Pagination page={params.page} total={total} perPage={PER_PAGE} onChange={goToPage} />
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default Shop;
