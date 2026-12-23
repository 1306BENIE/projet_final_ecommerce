import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_cart } from "../store/cartSlice";
import { formatMoney } from "../utils/money";
import useDocumentTitle from "../hooks/useDocumentTitle";
import PageBanner from "../components/ui/PageBanner";
import CartLine from "../components/cart/CartLine";
import { EmptyMessage, ErrorMessage } from "../components/ui/StatusMessage";

const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

const Summary = ({ cart }) => (
  <section aria-labelledby="titre-recap" className="rounded-md border border-slate-200 bg-white p-5 lg:sticky lg:top-4">
    <h2 id="titre-recap" className="mb-4 text-xl font-bold text-slate-700">
      Récapitulatif
    </h2>
    <dl className="flex flex-col gap-3 text-slate-600">
      <div className="flex justify-between">
        <dt>{plural(cart.itemCount, "article")}</dt>
        <dd className="font-semibold text-slate-800">{formatMoney(cart.subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>Livraison</dt>
        <dd className="text-sm">Calculée à l&apos;étape suivante</dd>
      </div>
      <div className="flex justify-between border-t border-slate-200 pt-3 text-lg">
        <dt className="font-bold text-slate-800">Sous-total</dt>
        <dd className="font-bold text-brand">{formatMoney(cart.subtotal)}</dd>
      </div>
    </dl>
    {cart.canCheckout ? (
      <Link
        to="/checkout"
        className="mt-5 block w-full rounded-md bg-brand px-5 py-3 text-center font-semibold text-white hover:bg-brand-dark"
      >
        Passer la commande
      </Link>
    ) : (
      <>
        <button
          type="button"
          disabled
          aria-describedby="commande-bloquee"
          className="mt-5 w-full cursor-not-allowed rounded-md bg-brand px-5 py-3 font-semibold text-white opacity-60"
        >
          Passer la commande
        </button>
        <p id="commande-bloquee" className="mt-2 text-center text-sm text-slate-500">
          Corrigez les articles signalés pour commander.
        </p>
      </>
    )}
  </section>
);

// Panier : articles groupés par boutique, puis articles indisponibles.
const Cart = () => {
  useDocumentTitle("Panier", { noindex: true });
  const dispatch = useDispatch();
  const { cart, status, error } = useSelector((state) => state.cart);

  // Toujours relire en arrivant : prix et stock ont pu changer depuis.
  useEffect(() => {
    dispatch(get_cart());
  }, [dispatch]);

  const empty = cart && cart.shops.length === 0 && cart.unavailable.length === 0;

  return (
    <>
      <PageBanner title="Mon panier" crumbs={[{ label: "Panier" }]} />
      <div className="page mt-10">
        {!cart && status === "failed" && <ErrorMessage message={error} onRetry={() => dispatch(get_cart())} />}
        {!cart && status !== "failed" && (
          <div role="status" className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <span className="sr-only">Chargement du panier…</span>
            <div className="h-72 animate-pulse rounded-md bg-slate-100" />
            <div className="h-56 animate-pulse rounded-md bg-slate-100" />
          </div>
        )}
        {empty && (
          <EmptyMessage>
            <p className="mb-4">Votre panier est vide.</p>
            <Link to="/shop" className="rounded-md bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark">
              Découvrir les produits
            </Link>
          </EmptyMessage>
        )}
        {cart && !empty && (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
            <div className="flex flex-col gap-6">
              {cart.shops.map((group) => (
                <section key={group.shop._id} aria-label={`Boutique ${group.shop.name}`} className="rounded-md border border-slate-200 bg-white px-5">
                  <h2 className="flex items-center justify-between border-b border-slate-200 py-3 font-bold text-slate-700">
                    <span>{group.shop.name}</span>
                    <span className="text-sm font-semibold text-slate-500">{formatMoney(group.subtotal)}</span>
                  </h2>
                  <ul className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <CartLine key={item.product._id} item={item} />
                    ))}
                  </ul>
                </section>
              ))}

              {cart.unavailable.length > 0 && (
                <section aria-labelledby="titre-indispo" className="rounded-md border border-red-200 bg-red-50/40 px-5">
                  <h2 id="titre-indispo" className="border-b border-red-200 py-3 font-bold text-red-700">
                    Indisponibles ({cart.unavailable.length})
                  </h2>
                  <ul className="divide-y divide-red-100">
                    {cart.unavailable.map((item) => (
                      <CartLine key={item.product._id} item={item} />
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <Summary cart={cart} />
          </div>
        )}
      </div>
    </>
  );
};

export default Cart;
