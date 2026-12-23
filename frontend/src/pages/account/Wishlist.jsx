import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiShoppingCart, FiTrash2 } from "react-icons/fi";
import { toast } from "sonner";
import { get_wishlist, remove_from_wishlist } from "../../store/wishlistSlice";
import { add_to_cart } from "../../store/cartSlice";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import ProductCard from "../../components/product/ProductCard";
import ProductImage from "../../components/product/ProductImage";
import { ProductGridSkeleton } from "../../components/ui/Skeletons";
import { EmptyMessage, ErrorMessage } from "../../components/ui/StatusMessage";

const showError = (error, fallback) => {
  if (!error?.sessionExpired) toast.error(error?.error || fallback);
};

// Produit disponible : carte produit (avec le cœur pour le retirer) + ajout rapide au panier.
const AvailableItem = ({ product }) => {
  const dispatch = useDispatch();
  const adding = useSelector((state) => Boolean(state.cart.pending[product._id]));

  const addToCart = async () => {
    try {
      await dispatch(add_to_cart({ productId: product._id, quantity: 1 })).unwrap();
      toast.success(`${product.name} ajouté au panier`);
    } catch (error) {
      showError(error, "Ajout impossible, veuillez réessayer");
    }
  };

  return (
    <li className="flex flex-col gap-2">
      <ProductCard product={product} />
      <button
        type="button"
        onClick={addToCart}
        disabled={adding || product.stock < 1}
        className="flex items-center justify-center gap-2 rounded-md border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-500 disabled:hover:bg-transparent"
      >
        <FiShoppingCart aria-hidden="true" />
        {product.stock < 1 ? "Rupture de stock" : adding ? "Ajout…" : "Ajouter au panier"}
        {product.stock > 0 && <span className="sr-only"> : {product.name}</span>}
      </button>
    </li>
  );
};

// Produit dont la boutique n'est plus visible : plus de fiche, seulement « Retirer ».
const UnavailableItem = ({ product }) => {
  const dispatch = useDispatch();
  const pending = useSelector((state) => Boolean(state.wishlist.pending[product._id]));
  const remove = async () => {
    try {
      await dispatch(remove_from_wishlist(product._id)).unwrap();
    } catch (error) {
      showError(error, "Action impossible, veuillez réessayer");
    }
  };
  return (
    <li className="flex items-center gap-4 py-3">
      <ProductImage image={product.images[0]} alt="" width={120} className="h-16 w-16 rounded opacity-50 grayscale" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-600">{product.name}</p>
        <p className="text-sm text-slate-500">N&apos;est plus disponible</p>
      </div>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label={`Retirer ${product.name} de ma liste de souhaits`}
        className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
      >
        <FiTrash2 aria-hidden="true" />
      </button>
    </li>
  );
};

const Wishlist = () => {
  useDocumentTitle("Liste de souhaits", { noindex: true });
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((state) => state.wishlist);

  useEffect(() => {
    dispatch(get_wishlist());
  }, [dispatch]);

  const available = items.filter((item) => item.available);
  const unavailable = items.filter((item) => !item.available);
  const loaded = status === "succeeded";

  return (
    <section aria-labelledby="titre-souhaits">
      <h2 id="titre-souhaits" className="mb-6 text-2xl font-bold text-slate-700">
        Ma liste de souhaits{loaded && items.length > 0 ? ` (${items.length})` : ""}
      </h2>
      {status === "failed" && <ErrorMessage message={error} onRetry={() => dispatch(get_wishlist())} />}
      {!loaded && status !== "failed" && items.length === 0 && (
        <ProductGridSkeleton count={3} columns="grid-cols-2 lg:grid-cols-3" />
      )}
      {loaded && items.length === 0 && (
        <EmptyMessage>
          <p className="mb-3">Aucun produit enregistré pour l&apos;instant.</p>
          <p className="mb-4 text-sm">Touchez le cœur d&apos;un produit pour le retrouver ici.</p>
          <Link to="/shop" className="font-semibold text-brand underline">
            Parcourir la boutique
          </Link>
        </EmptyMessage>
      )}
      {available.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {available.map((item) => (
            <AvailableItem key={item.product._id} product={item.product} />
          ))}
        </ul>
      )}
      {unavailable.length > 0 && (
        <div className="mt-8 rounded-md border border-slate-200 bg-white px-5">
          <h3 className="border-b border-slate-200 py-3 font-bold text-slate-600">Plus disponibles</h3>
          <ul className="divide-y divide-slate-100">
            {unavailable.map((item) => (
              <UnavailableItem key={item.product._id} product={item.product} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default Wishlist;
