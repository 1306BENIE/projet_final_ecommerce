import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_product } from "../store/productSlice";
import useDocumentTitle from "../hooks/useDocumentTitle";
import PageBanner from "../components/ui/PageBanner";
import HScroller from "../components/ui/HScroller";
import Price from "../components/ui/Price";
import Rating from "../components/ui/Rating";
import ProductCard from "../components/product/ProductCard";
import ProductImage from "../components/product/ProductImage";
import AddToCart from "../components/product/AddToCart";
import { DetailsSkeleton } from "../components/ui/Skeletons";
import { ErrorMessage } from "../components/ui/StatusMessage";

// Galerie : grande image + vignettes. Remontée (key) à chaque produit.
const Gallery = ({ product }) => {
  const [selected, setSelected] = useState(0);
  const images = product.images;

  return (
    <div>
      <div className="overflow-hidden rounded-md border border-slate-200">
        <ProductImage
          image={images[selected]}
          alt={images.length > 1 ? `${product.name}, vue ${selected + 1} sur ${images.length}` : product.name}
          width={900}
          eager
          className="aspect-square w-full"
        />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-6 gap-2">
          {images.map((image, i) => (
            <li key={image._id}>
              <button
                type="button"
                onClick={() => setSelected(i)}
                aria-label={`Afficher la vue ${i + 1}`}
                aria-pressed={i === selected}
                className={`block w-full overflow-hidden rounded border-2 ${
                  i === selected ? "border-brand" : "border-transparent hover:border-slate-300"
                }`}
              >
                <ProductImage image={image} alt="" width={160} className="aspect-square w-full" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const Info = ({ product }) => {
  const inStock = product.stock > 0;
  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-3xl font-bold text-slate-700">{product.name}</h2>
      <div className="flex items-center gap-3 text-sm">
        {product.rating > 0 ? <Rating value={product.rating} className="text-lg" /> : <span className="text-slate-500">Pas encore d&apos;avis</span>}
      </div>
      <Price product={product} size="lg" />

      <dl className="grid grid-cols-[8rem_1fr] gap-y-3 border-y border-slate-200 py-5 text-slate-600">
        <dt className="font-semibold text-slate-800">Disponibilité</dt>
        <dd className={inStock ? "font-semibold text-green-600" : "font-semibold text-red-600"}>
          {inStock ? `En stock (${product.stock})` : "Rupture de stock"}
        </dd>
        <dt className="font-semibold text-slate-800">Marque</dt>
        <dd>{product.brand}</dd>
        {product.category && (
          <>
            <dt className="font-semibold text-slate-800">Catégorie</dt>
            <dd>
              <Link to={`/shop?category=${product.category.slug}`} className="text-brand hover:underline">
                {product.category.name}
              </Link>
            </dd>
          </>
        )}
        {product.shop?.name && (
          <>
            <dt className="font-semibold text-slate-800">Vendu par</dt>
            <dd>{product.shop.name}</dd>
          </>
        )}
      </dl>
      <AddToCart key={product._id} product={product} />
    </div>
  );
};

const ProductDetails = () => {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const { slug: loadedSlug, product, related, moreFromShop, status, error, notFound } = useSelector((state) => state.product);

  useEffect(() => {
    dispatch(get_product(slug));
  }, [dispatch, slug]);

  // Tant que la fiche affichée n'est pas celle de l'URL, on montre le chargement.
  const current = loadedSlug === slug && status === "succeeded" && product?.slug === slug;
  useDocumentTitle(current ? product.name : notFound ? "Produit introuvable" : "Produit");

  if (loadedSlug === slug && status === "failed") {
    return (
      <>
        <PageBanner title={notFound ? "Produit introuvable" : "Produit"} crumbs={[{ label: "Boutique", to: "/shop" }, { label: "Produit" }]} />
        <div className="page mt-10">
          {notFound ? (
            <div className="rounded-md border border-dashed border-slate-300 p-10 text-center text-slate-600">
              <p className="mb-4">Ce produit n&apos;existe pas ou n&apos;est plus disponible.</p>
              <Link to="/shop" className="font-semibold text-brand underline">
                Voir tous les produits
              </Link>
            </div>
          ) : (
            <ErrorMessage message={error} onRetry={() => dispatch(get_product(slug))} />
          )}
        </div>
      </>
    );
  }

  if (!current) {
    return (
      <div className="page mt-10">
        <DetailsSkeleton />
      </div>
    );
  }

  const crumbs = [
    { label: "Boutique", to: "/shop" },
    ...(product.category ? [{ label: product.category.name, to: `/shop?category=${product.category.slug}` }] : []),
    { label: product.name },
  ];

  return (
    <>
      <PageBanner title="Détails du produit" crumbs={crumbs} />

      <div className="page mt-10 grid gap-10 md:grid-cols-2">
        <Gallery key={product._id} product={product} />
        <Info product={product} />
      </div>

      <div className="page mt-12 flex flex-col gap-10 lg:flex-row">
        <section className="min-w-0 flex-1" aria-labelledby="titre-description">
          <h2 id="titre-description" className="mb-3 rounded-sm bg-brand px-5 py-2 font-semibold text-white">
            Description
          </h2>
          <p className="whitespace-pre-line leading-relaxed text-slate-600">{product.description}</p>
        </section>

        {moreFromShop.length > 0 && (
          <aside className="lg:w-80" aria-labelledby="titre-boutique">
            <h2 id="titre-boutique" className="mb-3 bg-slate-200 px-4 py-2 font-bold text-slate-700">
              De la même boutique{product.shop?.name ? ` : ${product.shop.name}` : ""}
            </h2>
            <ul className="flex flex-col gap-4">
              {moreFromShop.map((item) => (
                <li key={item._id}>
                  <ProductCard product={item} layout="list" />
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {related.length > 0 && (
        <section className="page mt-14" aria-labelledby="titre-similaires">
          <h2 id="titre-similaires" className="mb-6 text-2xl font-bold text-slate-700">
            Produits similaires
          </h2>
          <HScroller label="Produits similaires">
            {related.map((item) => (
              <li key={item._id} className="w-56 shrink-0 snap-start">
                <ProductCard product={item} />
              </li>
            ))}
          </HScroller>
        </section>
      )}
    </>
  );
};

export default ProductDetails;
