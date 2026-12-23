import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiLock } from "react-icons/fi";
import { get_checkout, place_order } from "../store/orderSlice";
import { formatMoney } from "../utils/money";
import { plural } from "../utils/orders";
import { checkShippingAddress } from "../utils/validation";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useForm from "../hooks/useForm";
import PageBanner from "../components/ui/PageBanner";
import TextField from "../components/auth/TextField";
import FormAlert from "../components/auth/FormAlert";
import PendingOrderNotice from "../components/order/PendingOrderNotice";
import { EmptyMessage, ErrorMessage } from "../components/ui/StatusMessage";

const EMPTY = { fullName: "", phone: "", address: "", city: "", region: "" };

// Récapitulatif : articles par boutique, livraison par boutique, total.
// Tout vient du serveur ; la commande reprendra exactement ces montants.
const Summary = ({ cart, summary }) => (
  <section aria-labelledby="titre-recap" className="rounded-md border border-slate-200 bg-white p-5">
    <h2 id="titre-recap" className="mb-4 text-xl font-bold text-slate-700">
      Votre commande
    </h2>
    {cart.shops.map((group) => (
      <div key={group.shop._id} className="mb-4 border-b border-slate-100 pb-4">
        <h3 className="mb-2 font-semibold text-slate-700">{group.shop.name}</h3>
        <ul className="flex flex-col gap-1 text-sm text-slate-600">
          {group.items.map((item) => (
            <li key={item.product._id} className="flex justify-between gap-4">
              <span className="min-w-0 truncate">
                {item.product.name} <span className="text-slate-500">× {item.quantity}</span>
              </span>
              <span className="shrink-0">{formatMoney(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </div>
    ))}
    <dl className="flex flex-col gap-2 text-slate-600">
      <div className="flex justify-between">
        <dt>{plural(summary.itemCount, "article")}</dt>
        <dd className="font-semibold text-slate-800">{formatMoney(summary.subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>
          Livraison
          {cart.shops.length > 1 && (
            <span className="block text-xs text-slate-500">
              {cart.shops.length} boutiques × {formatMoney(summary.shippingFeePerShop)}
            </span>
          )}
        </dt>
        <dd className="font-semibold text-slate-800">
          {summary.shippingFee > 0 ? formatMoney(summary.shippingFee) : "Offerte"}
        </dd>
      </div>
      <div className="flex justify-between border-t border-slate-200 pt-3 text-lg">
        <dt className="font-bold text-slate-800">Total</dt>
        <dd className="font-bold text-brand">{formatMoney(summary.total)}</dd>
      </div>
    </dl>
  </section>
);

const Checkout = () => {
  useDocumentTitle("Commander", { noindex: true });
  const dispatch = useDispatch();
  const { data, status, error } = useSelector((state) => state.order.checkout);
  const { field, submit, submitting, serverError, setValues } = useForm(EMPTY);
  const [redirecting, setRedirecting] = useState(false);
  const prefilled = useRef(false);

  // Toujours relire en arrivant : panier, prix et stock ont pu changer.
  useEffect(() => {
    dispatch(get_checkout());
  }, [dispatch]);

  // Adresse de la dernière commande proposée par défaut (une seule fois).
  useEffect(() => {
    if (data?.lastAddress && !prefilled.current) {
      prefilled.current = true;
      setValues({ ...EMPTY, ...data.lastAddress });
    }
  }, [data, setValues]);

  const onSubmit = (event) =>
    submit(event, checkShippingAddress, async (values) => {
      try {
        const { checkoutUrl } = await dispatch(place_order(values)).unwrap();
        // Le paiement se fait sur la page sécurisée de Stripe.
        setRedirecting(true);
        window.location.assign(checkoutUrl);
      } catch (failure) {
        // Panier modifié, commande déjà en attente... : l'écran est remis à jour.
        if (!failure?.sessionExpired) dispatch(get_checkout());
        throw failure;
      }
    });

  const cart = data?.cart;
  const busy = submitting || redirecting;

  let content;
  if (!data && status === "failed") {
    content = <ErrorMessage message={error} onRetry={() => dispatch(get_checkout())} />;
  } else if (!data) {
    content = (
      <div role="status" className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <span className="sr-only">Préparation de votre commande…</span>
        <div className="h-96 animate-pulse rounded-md bg-slate-100" />
        <div className="h-72 animate-pulse rounded-md bg-slate-100" />
      </div>
    );
  } else if (data.pendingOrder) {
    content = (
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <PendingOrderNotice order={data.pendingOrder} showLink onSettled={() => dispatch(get_checkout())} />
        <p className="text-sm text-slate-600">Réglez ou annulez cette commande avant d&apos;en passer une nouvelle.</p>
      </div>
    );
  } else if (cart.itemCount === 0) {
    content = (
      <EmptyMessage>
        <p className="mb-4">Votre panier est vide.</p>
        <Link to="/shop" className="rounded-md bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark">
          Découvrir les produits
        </Link>
      </EmptyMessage>
    );
  } else if (!cart.canCheckout) {
    content = (
      <EmptyMessage>
        <p className="mb-4">Certains articles de votre panier sont à corriger (quantité supérieure au stock).</p>
        <Link to="/cart" className="rounded-md bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark">
          Retour au panier
        </Link>
      </EmptyMessage>
    );
  } else {
    content = (
      <form onSubmit={onSubmit} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
        <section aria-labelledby="titre-adresse" className="rounded-md border border-slate-200 bg-white p-6">
          <h2 id="titre-adresse" className="mb-5 text-xl font-bold text-slate-700">
            Adresse de livraison
          </h2>
          <div className="flex flex-col gap-4">
            <FormAlert message={serverError} />
            {cart.unavailable.length > 0 && (
              <p className="rounded-md bg-slate-100 px-4 py-3 text-sm text-slate-600">
                {plural(cart.unavailable.length, "article indisponible")} de votre panier ne{" "}
                {cart.unavailable.length > 1 ? "seront" : "sera"} pas commandé{cart.unavailable.length > 1 ? "s" : ""}.
              </p>
            )}
            <TextField label="Nom complet" autoComplete="name" required {...field("fullName")} />
            <TextField
              label="Téléphone"
              type="tel"
              autoComplete="tel"
              hint="Le livreur vous appellera à ce numéro"
              required
              {...field("phone")}
            />
            <TextField label="Adresse" autoComplete="street-address" required {...field("address")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Ville" autoComplete="address-level2" required {...field("city")} />
              <TextField label="Région" autoComplete="address-level1" required {...field("region")} />
            </div>
          </div>
        </section>
        <div className="flex flex-col gap-4 lg:sticky lg:top-4">
          <Summary cart={cart} summary={data.summary} />
          {data.paymentsEnabled ? (
            <button
              type="submit"
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-md bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70"
            >
              <FiLock aria-hidden="true" />
              {redirecting ? "Redirection vers le paiement…" : submitting ? "Création de la commande…" : `Payer ${formatMoney(data.summary.total)}`}
            </button>
          ) : (
            <p role="status" className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm text-slate-600">
              Le paiement en ligne n&apos;est pas encore activé sur cette boutique.
            </p>
          )}
          <p className="text-center text-xs text-slate-500">
            Paiement par carte sur la page sécurisée de Stripe. Vos coordonnées bancaires ne passent jamais par notre
            site.
          </p>
        </div>
      </form>
    );
  }

  return (
    <>
      <PageBanner title="Commander" crumbs={[{ label: "Panier", to: "/cart" }, { label: "Commander" }]} />
      <div className="page mt-10">{content}</div>
    </>
  );
};

export default Checkout;
