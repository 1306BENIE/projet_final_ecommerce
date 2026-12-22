import React, { useEffect, useId, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { MdCurrencyExchange } from "react-icons/md";
import { toast } from "sonner";
import Pagination from "../Pagination";
import StatusBadge from "../components/StatusBadge";
import {
  get_seller_payouts,
  refresh_stripe_account,
  request_payout,
  start_stripe_onboarding,
} from "../../store/Reducers/payoutReducer";
import { CURRENCY, formatMoney, minorToInput, toMinorUnits } from "../../utils/money";
import { formatDateTime } from "../../utils/orderStatus";
import { PAYOUT_STATUS, payoutDetails } from "../../utils/payoutStatus";

const CURRENCY_SYMBOL =
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: CURRENCY })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value || CURRENCY;

const COLUMNS = ["Demandée le", "Montant", "Statut", "Détails", "Traitée le"];
const panel = "bg-[#6a5fdf] text-[#d0d2d6] rounded-md p-5";
const button =
  "rounded-md px-5 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 hover:shadow-md";

const StatCard = ({ label, value, hint, bg, iconBg }) => (
  <div className={`flex justify-between items-center rounded-md gap-3 p-5 ${bg}`}>
    <div className="flex flex-col text-[#3f3d3d]">
      <span className="text-2xl font-bold">{value}</span>
      <span className="text-sm font-bold">{label}</span>
      {hint && <span className="text-xs mt-1">{hint}</span>}
    </div>
    <div className={`w-[40px] h-[48px] rounded-full ${iconBg} flex justify-center items-center text-xl shrink-0`}>
      <MdCurrencyExchange className="text-[#fae8e8]" aria-hidden="true" />
    </div>
  </div>
);

// Compte de versement Stripe Connect : relier, terminer, vérifier.
const StripeAccount = ({ stripe, busy, onConnect, onRefresh }) => {
  if (!stripe.enabled && !stripe.connected) {
    return (
      <p className="text-sm">
        Les virements Stripe ne sont pas activés sur la plateforme. Envoyez votre demande : l'équipe vous paiera par
        mobile money ou virement, et la référence du paiement apparaîtra dans l'historique.
      </p>
    );
  }
  if (stripe.ready) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="px-2 py-0.5 rounded bg-green-600 text-white font-semibold">Prêt pour les virements</span>
        <span>Vos retraits peuvent être versés directement sur votre compte Stripe.</span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>
        {stripe.connected
          ? "Votre compte Stripe n'est pas encore prêt : terminez le formulaire de Stripe (identité, compte bancaire)."
          : "Reliez un compte Stripe pour recevoir vos retraits par virement. Sinon, l'équipe vous paiera par mobile money ou virement."}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onConnect} disabled={Boolean(busy)} className={`${button} bg-indigo-800`}>
          {busy === "onboarding"
            ? "Ouverture de Stripe…"
            : stripe.connected
              ? "Terminer la configuration"
              : "Relier un compte Stripe"}
        </button>
        {stripe.connected && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={Boolean(busy)}
            className="rounded-md px-5 py-2 border border-[#d0d2d6] font-medium disabled:opacity-60"
          >
            {busy === "refresh" ? "Vérification…" : "Vérifier l'état"}
          </button>
        )}
      </div>
    </div>
  );
};

// Formulaire de demande de retrait (montant saisi dans la devise, envoyé en unités mineures).
const RequestForm = ({ balance, minAmount, busy, onSubmit }) => {
  const id = useId();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const pending = balance.requested > 0;
  const canWithdraw = !pending && balance.available >= minAmount;

  const submit = async (e) => {
    e.preventDefault();
    const minor = toMinorUnits(amount);
    let problem = "";
    if (minor === null || minor === 0) problem = "Saisissez un montant valide.";
    else if (minor < minAmount) problem = `Le montant minimum de retrait est de ${formatMoney(minAmount)}.`;
    else if (minor > balance.available) problem = `Votre solde disponible est de ${formatMoney(balance.available)}.`;
    setError(problem);
    if (problem) return;
    if (await onSubmit(minor)) setAmount("");
  };

  if (pending) {
    return (
      <p role="status" className="text-sm">
        Votre demande de <strong>{formatMoney(balance.requested)}</strong> est en attente de traitement par l'équipe.
        Vous pourrez en envoyer une nouvelle une fois celle-ci traitée.
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={`${id}-amount`} className="block mb-1 font-medium">
        Montant à retirer ({CURRENCY_SYMBOL})
      </label>
      <div className="flex flex-wrap gap-3">
        <input
          id={`${id}-amount`}
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError("");
          }}
          disabled={!canWithdraw || busy === "request"}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
          className="px-4 py-2 flex-1 min-w-[140px] focus:border-indigo-200 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6] disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => {
            setAmount(minorToInput(balance.available));
            setError("");
          }}
          disabled={!canWithdraw || busy === "request"}
          className="rounded-md px-4 py-2 border border-[#d0d2d6] font-medium disabled:opacity-60"
        >
          Tout retirer
        </button>
        <button type="submit" disabled={!canWithdraw || busy === "request"} className={`${button} bg-red-500`}>
          {busy === "request" ? "Envoi…" : "Envoyer la demande"}
        </button>
      </div>
      <p id={`${id}-help`} className="text-xs mt-2">
        Disponible : {formatMoney(balance.available)} · minimum : {formatMoney(minAmount)}
      </p>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm mt-2 font-semibold text-yellow-200">
          {error}
        </p>
      )}
    </form>
  );
};

const Payments = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { seller, busy } = useSelector((state) => state.payout);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const parPage = 10;

  useEffect(() => {
    dispatch(get_seller_payouts({ page, parPage }));
  }, [dispatch, page, reloadKey]);

  // Retour du formulaire Stripe : l'état du compte est relu par le serveur.
  const stripeReturn = searchParams.get("stripe");
  useEffect(() => {
    if (!stripeReturn) return;
    setSearchParams({}, { replace: true });
    if (stripeReturn === "refresh") {
      toast.info("Le lien Stripe a expiré : cliquez sur « Terminer la configuration » pour reprendre.");
      return;
    }
    dispatch(refresh_stripe_account())
      .unwrap()
      .then(({ stripe }) =>
        stripe.ready
          ? toast.success("Votre compte Stripe est prêt à recevoir des virements")
          : toast.info("Stripe vérifie encore vos informations, ou le formulaire n'est pas terminé.")
      )
      .catch((err) => toast.error(err?.error || "Impossible de vérifier votre compte Stripe"));
  }, [stripeReturn, setSearchParams, dispatch]);

  const connect = async () => {
    try {
      const { url } = await dispatch(start_stripe_onboarding()).unwrap();
      window.location.assign(url);
    } catch (err) {
      toast.error(err?.error || "Impossible d'ouvrir Stripe, veuillez réessayer");
    }
  };

  const refresh = async () => {
    try {
      const { stripe } = await dispatch(refresh_stripe_account()).unwrap();
      if (stripe.ready) toast.success("Votre compte Stripe est prêt à recevoir des virements");
      else toast.info("Votre compte Stripe n'est pas encore prêt.");
    } catch (err) {
      toast.error(err?.error || "Impossible de vérifier votre compte Stripe");
    }
  };

  const sendRequest = async (amount) => {
    try {
      await dispatch(request_payout(amount)).unwrap();
      toast.success("Demande de retrait envoyée");
      if (page === 1) setReloadKey((k) => k + 1);
      else setPage(1);
      return true;
    } catch (err) {
      toast.error(err?.error || "Demande impossible, veuillez réessayer");
      setReloadKey((k) => k + 1);
      return false;
    }
  };

  if (!seller.loaded) {
    return (
      <div className="px-2 md:px-7 py-5">
        {seller.error ? (
          <div role="alert" className={panel}>
            <p className="mb-2">{seller.error}</p>
            <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
              Réessayer
            </button>
          </div>
        ) : (
          <p role="status">Chargement de vos paiements…</p>
        )}
      </div>
    );
  }

  const { balance, stripe, payouts, totalPayout, commissionPercent, minAmount } = seller;

  return (
    <div className="px-2 md:px-7 py-5">
      <h1 className="text-[20px] font-bold mb-3">Paiements</h1>
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-5">
        <StatCard
          label="Ventes totales"
          value={formatMoney(balance.sales)}
          hint={`dont ${formatMoney(balance.commission)} de commission`}
          bg="bg-[#fae8e8]"
          iconBg="bg-[#fa0305]"
        />
        <StatCard label="Montant disponible" value={formatMoney(balance.available)} bg="bg-[#eae5eb]" iconBg="bg-[#760077]" />
        <StatCard label="Montant retiré" value={formatMoney(balance.withdrawn)} bg="bg-[#e9feea]" iconBg="bg-[#038000]" />
        <StatCard
          label="En attente de livraison"
          value={formatMoney(balance.upcoming)}
          hint="Retirable une fois la commande livrée"
          bg="bg-[#ecebff]"
          iconBg="bg-[#0200f8]"
        />
      </div>

      <p className="text-sm mb-5">
        La plateforme prélève {commissionPercent.toLocaleString("fr-FR")} % du prix des articles (les frais de livraison
        vous reviennent). Les montants ci-dessus sont déjà calculés après commission.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <section className={panel} aria-labelledby="retrait-titre">
          <h2 id="retrait-titre" className="text-lg font-semibold mb-4">
            Demander un retrait
          </h2>
          <RequestForm balance={balance} minAmount={minAmount} busy={busy} onSubmit={sendRequest} />
        </section>
        <section className={panel} aria-labelledby="stripe-titre">
          <h2 id="stripe-titre" className="text-lg font-semibold mb-4">
            Compte de versement Stripe
          </h2>
          <StripeAccount stripe={stripe} busy={busy} onConnect={connect} onRefresh={refresh} />
        </section>
      </div>

      <section className={panel} aria-labelledby="historique-titre">
        <h2 id="historique-titre" className="text-lg font-semibold mb-4">
          Historique des retraits
        </h2>
        <div className="relative overflow-x-auto">
          <table className={`w-full text-left text-sm ${seller.loading ? "opacity-60" : ""}`}>
            <thead className="uppercase border-b border-slate-700">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3 whitespace-nowrap">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="py-6 px-4 text-center">
                    Aucune demande de retrait pour l'instant
                  </td>
                </tr>
              ) : (
                payouts.map((payout) => (
                  <tr key={payout._id} className="align-top">
                    <td className="py-3 px-4 whitespace-nowrap">{formatDateTime(payout.createdAt)}</td>
                    <td className="py-3 px-4 whitespace-nowrap font-semibold">{formatMoney(payout.amount)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge statuses={PAYOUT_STATUS} status={payout.status} />
                    </td>
                    <td className="py-3 px-4 min-w-[200px] break-words">{payoutDetails(payout)}</td>
                    <td className="py-3 px-4 whitespace-nowrap">{formatDateTime(payout.processedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPayout > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination pageNumber={page} setpageNumber={setPage} totalItem={totalPayout} parPage={parPage} showItem={3} />
          </div>
        )}
      </section>
    </div>
  );
};

export default Payments;
