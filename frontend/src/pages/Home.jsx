import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_banners, get_categories, get_sections } from "../store/homeSlice";
import useDocumentTitle from "../hooks/useDocumentTitle";
import HScroller from "../components/ui/HScroller";
import BannerCarousel from "../components/home/BannerCarousel";
import { imageUrl } from "../utils/images";
import ProductCard from "../components/product/ProductCard";
import ProductMiniList from "../components/product/ProductMiniList";
import { ProductGridSkeleton, LineSkeleton } from "../components/ui/Skeletons";
import { EmptyMessage, ErrorMessage } from "../components/ui/StatusMessage";

const SectionTitle = ({ children }) => (
  <div className="mb-8 flex flex-col items-center">
    <h2 className="text-3xl font-bold text-slate-700">{children}</h2>
    <span aria-hidden="true" className="mt-4 h-0.5 w-24 bg-brand" />
  </div>
);

const Hero = () => (
  <section className="page mt-2">
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-brand-dark via-brand to-emerald-400 px-6 py-14 text-white sm:px-12 sm:py-20">
      <div aria-hidden="true" className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
      <div aria-hidden="true" className="absolute -bottom-24 right-24 h-72 w-72 rounded-full bg-white/10" />
      <div className="relative max-w-xl">
        <p className="mb-3 font-semibold uppercase tracking-wider text-white/80">Boutiques locales vérifiées</p>
        <h1 className="mb-4 text-4xl font-bold leading-tight sm:text-5xl">Tout ce qu&apos;il vous faut, près de chez vous</h1>
        <p className="mb-8 text-lg text-white/90">
          Parcourez les produits de nos vendeurs, comparez les prix et découvrez les promotions du moment.
        </p>
        <Link
          to="/shop"
          className="inline-block rounded-md bg-white px-7 py-3 font-bold text-brand-dark shadow hover:bg-brand-light"
        >
          Découvrir la boutique
        </Link>
      </div>
    </div>
  </section>
);

const Categories = () => {
  const dispatch = useDispatch();
  const { categories, categoriesStatus, categoriesError } = useSelector((state) => state.home);

  if (categoriesStatus === "failed") {
    return <ErrorMessage message={categoriesError} onRetry={() => dispatch(get_categories())} />;
  }
  if (categoriesStatus !== "succeeded") return <LineSkeleton lines={1} label="Chargement des catégories…" />;
  if (categories.length === 0) return <EmptyMessage>Aucune catégorie pour le moment.</EmptyMessage>;

  return (
    <HScroller label="Catégories">
      {categories.map((category) => (
        <li key={category._id} className="w-36 shrink-0 snap-start sm:w-44">
          <Link
            to={`/shop?category=${category.slug}`}
            className="group relative block h-44 overflow-hidden rounded-md border border-slate-200"
          >
            <img
              src={imageUrl(category.image, 400)}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8 text-center font-bold text-white">
              {category.name}
            </span>
          </Link>
        </li>
      ))}
    </HScroller>
  );
};

const Home = () => {
  const dispatch = useDispatch();
  const { sections, sectionsStatus, sectionsError, banners, bannersStatus } = useSelector((state) => state.home);
  useDocumentTitle("Accueil", {
    path: "/",
    description: "Achetez en ligne auprès des boutiques locales vérifiées : promotions, nouveautés et produits les mieux notés.",
  });

  useEffect(() => {
    dispatch(get_sections());
    dispatch(get_banners());
  }, [dispatch]);

  const loading = sectionsStatus === "idle" || sectionsStatus === "loading";
  const columns = [
    { title: "Nouveautés", products: sections.latest },
    { title: "Mieux notés", products: sections.topRated },
    { title: "En promotion", products: sections.discounted },
  ].filter((column) => column.products.length > 0);

  // Le temps de charger les bannières, la place du carrousel est réservée (pas
  // de saut de mise en page) ; sans bannière, le bandeau par défaut s'affiche.
  const bannersLoading = bannersStatus === "idle" || bannersStatus === "loading";
  let top = <Hero />;
  if (banners.length > 0) top = <BannerCarousel banners={banners} />;
  else if (bannersLoading) {
    top = (
      <div className="page mt-2" aria-hidden="true">
        <div className="aspect-[8/3] w-full animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }
  // Le bandeau par défaut porte le titre de la page ; sans lui, un titre
  // réservé aux lecteurs d'écran garde un h1 unique sur l'accueil.
  const heroShown = banners.length === 0 && !bannersLoading;

  return (
    <>
      {!heroShown && <h1 className="sr-only">Easy Shop : les boutiques locales près de chez vous</h1>}
      {top}

      <section className="page mt-16" aria-labelledby="titre-categories">
        <SectionTitle>
          <span id="titre-categories">Nos catégories</span>
        </SectionTitle>
        <Categories />
      </section>

      <section className="page mt-16">
        <SectionTitle>Produits à la une</SectionTitle>
        {loading && <ProductGridSkeleton count={8} />}
        {sectionsStatus === "failed" && <ErrorMessage message={sectionsError} onRetry={() => dispatch(get_sections())} />}
        {sectionsStatus === "succeeded" && sections.featured.length === 0 && (
          <EmptyMessage>Aucun produit pour le moment : nos vendeurs préparent leurs boutiques.</EmptyMessage>
        )}
        {sectionsStatus === "succeeded" && sections.featured.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {sections.featured.map((product) => (
              <li key={product._id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {sectionsStatus === "succeeded" && columns.length > 0 && (
        <div className="page mt-16 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {columns.map((column) => (
            <ProductMiniList key={column.title} title={column.title} products={column.products} />
          ))}
        </div>
      )}
    </>
  );
};

export default Home;
