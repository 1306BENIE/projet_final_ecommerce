import { Link } from "react-router-dom";
import ProductImage from "./ProductImage";
import Price from "../ui/Price";
import Rating from "../ui/Rating";
import WishlistButton from "./WishlistButton";

// Carte produit : toute la carte est un lien vers la fiche. Le cœur (liste de
// souhaits) est posé PAR-DESSUS, à côté du lien et non dedans : un bouton
// dans un lien est invalide et mal annoncé par les lecteurs d'écran.
// layout="list" : image à gauche, texte à droite (vue liste du catalogue).
const ProductCard = ({ product, layout = "grid" }) => {
  const list = layout === "list";
  const outOfStock = product.stock === 0;

  return (
    <div className="group relative h-full transition hover:-translate-y-1">
      <Link
        to={`/product/${product.slug}`}
        className={`flex h-full overflow-hidden rounded-md border border-slate-200 bg-white transition group-hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${
          list ? "flex-row gap-4" : "flex-col"
        }`}
      >
        <div className={`relative shrink-0 overflow-hidden ${list ? "w-36 sm:w-48" : "w-full"}`}>
          <ProductImage
            image={product.images[0]}
            alt={product.name}
            className={`aspect-square w-full transition duration-500 group-hover:scale-105 ${outOfStock ? "opacity-60" : ""}`}
          />
          {product.discount > 0 && (
            <span className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-1 text-xs font-semibold text-white">
              -{product.discount} %
            </span>
          )}
          {outOfStock && (
            <span className="absolute bottom-2 left-2 rounded bg-slate-800/80 px-2 py-1 text-xs font-semibold text-white">
              Rupture de stock
            </span>
          )}
        </div>

        {/* pr-12 en liste : laisse la place au cœur, posé en haut à droite. */}
        <div className={`flex flex-1 flex-col gap-1 ${list ? "py-3 pr-12" : "p-3"}`}>
          <h3 className="line-clamp-2 font-semibold text-slate-700 group-hover:text-brand">{product.name}</h3>
          {product.shop?.name && <p className="text-xs text-slate-500">{product.shop.name}</p>}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
            <Price product={product} />
            {product.rating > 0 && <Rating value={product.rating} className="text-sm" />}
          </div>
        </div>
      </Link>
      <WishlistButton product={product} className="absolute right-2 top-2" />
    </div>
  );
};

export default ProductCard;
