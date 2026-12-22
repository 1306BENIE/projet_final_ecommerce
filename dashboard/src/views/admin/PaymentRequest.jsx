import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Pagination from "../Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import FormDialog from "../components/FormDialog";
import StatusBadge from "../components/StatusBadge";
import { get_admin_payouts, pay_manually, pay_with_stripe, reject_payout } from "../../store/Reducers/payoutReducer";
import { formatMoney } from "../../utils/money";
import { formatDateTime } from "../../utils/orderStatus";
import { PAYOUT_STATUS, payoutDetails } from "../../utils/payoutStatus";

const FILTERS = [
  { value: "pending", label: "En attente" },
  { value: "paid", label: "Versées" },
  { value: "rejected", label: "Refusées" },
  { value: "", label: "Toutes" },
];
const COLUMNS = ["Demandée le", "Vendeur", "Montant", "Statut", "Versement"];
const inputClass =
  "px-4 py-2 focus:border-indigo-500 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]";
const actionClass = "px-3 py-1 rounded text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50";

const sellerLabel = (payout) => payout.seller?.shopName || payout.seller?.name || "Vendeur supprimé";

// Demandes de retrait des vendeurs : virement Stripe Connect, paiement manuel
// (mobile money, banque) avec référence, ou refus motivé.
const PaymentRequest = () => {
  const dispatch = useDispatch();
  const { admin, busy } = useSelector((state) => state.payout);
  const { payouts, totalPayout, loading, error, stripeEnabled } = admin;
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [parPage, setParPage] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);
  // { type: "stripe" | "manual" | "reject", payout }
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    dispatch(get_admin_payouts({ status, page, parPage }));
  }, [dispatch, status, page, parPage, reloadKey]);

  const closeDialog = useCallback(() => setDialog(null), []);

  // Après traitement, la demande quitte la liste « En attente » : on recharge.
  const reload = () => {
    if (status === "pending" && payouts.length === 1 && page > 1) setPage((p) => p - 1);
    else setReloadKey((k) => k + 1);
  };

  const run = async (action, success) => {
    try {
      await dispatch(action).unwrap();
      toast.success(success);
      setDialog(null);
      reload();
    } catch (err) {
      toast.error(err?.error || "Action impossible, veuillez réessayer");
      // Un échec de virement est enregistré sur la demande : la liste le montre.
      setDialog(null);
      setReloadKey((k) => k + 1);
    }
  };

  const target = dialog?.payout;
  const amountFor = target ? `${formatMoney(target.amount)} à ${sellerLabel(target)}` : "";

  const messageRow = (content) => (
    <tr>
      <td colSpan={COLUMNS.length} className="py-6 px-4 text-center">
        {content}
      </td>
    </tr>
  );

  const renderActions = (payout) => {
    const stripeBlocked = !stripeEnabled
      ? "Les virements Stripe ne sont pas configurés sur le serveur"
      : !payout.seller?.stripeReady
        ? "Ce vendeur n'a pas de compte Stripe prêt : payez-le manuellement"
        : "";
    const disabled = Boolean(busy);
    const label = sellerLabel(payout);
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialog({ type: "stripe", payout })}
            disabled={disabled || Boolean(stripeBlocked)}
            title={stripeBlocked || undefined}
            aria-label={`Virement Stripe à ${label}`}
            className={`${actionClass} bg-indigo-800 text-white`}
          >
            Virement Stripe
          </button>
          <button
            type="button"
            onClick={() => setDialog({ type: "manual", payout })}
            disabled={disabled}
            aria-label={`Marquer payée manuellement la demande de ${label}`}
            className={`${actionClass} bg-green-700 text-white`}
          >
            Payé manuellement
          </button>
          <button
            type="button"
            onClick={() => setDialog({ type: "reject", payout })}
            disabled={disabled}
            aria-label={`Refuser la demande de ${label}`}
            className={`${actionClass} bg-red-600 text-white`}
          >
            Refuser
          </button>
        </div>
        {stripeBlocked && <span className="text-xs">{stripeBlocked}.</span>}
        {payout.failureMessage && (
          <span role="note" className="text-xs font-semibold text-yellow-200">
            Dernier virement Stripe échoué : {payout.failureMessage}
          </span>
        )}
        {busy === payout._id && <span role="status" className="text-xs">Traitement…</span>}
      </div>
    );
  };

  const renderRows = () => {
    if (error && payouts.length === 0) {
      return messageRow(
        <>
          <p className="mb-2">{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        </>
      );
    }
    if (loading && payouts.length === 0) return messageRow("Chargement des demandes…");
    if (payouts.length === 0) {
      return messageRow(status === "pending" ? "Aucune demande en attente" : "Aucune demande");
    }
    return payouts.map((payout) => (
      <tr key={payout._id} className={`align-top border-b border-slate-700/50 ${loading ? "opacity-60" : ""}`}>
        <td className="py-3 px-4 whitespace-nowrap">{formatDateTime(payout.createdAt)}</td>
        <td className="py-3 px-4 min-w-[180px]">
          {payout.seller ? (
            <>
              <Link to={`/admin/dashboard/seller/details/${payout.seller._id}`} className="font-semibold underline">
                {sellerLabel(payout)}
              </Link>
              <span className="block text-xs">{payout.seller.name}</span>
              <span className="block text-xs break-all">{payout.seller.email}</span>
              <span className="block text-xs mt-1">
                {payout.seller.stripeReady ? "Compte Stripe prêt" : "Pas de compte Stripe prêt"}
              </span>
            </>
          ) : (
            "Vendeur supprimé"
          )}
        </td>
        <td className="py-3 px-4 whitespace-nowrap font-semibold">{formatMoney(payout.amount)}</td>
        <td className="py-3 px-4">
          <StatusBadge statuses={PAYOUT_STATUS} status={payout.status} />
        </td>
        <td className="py-3 px-4 min-w-[240px]">
          {payout.status === "pending" ? (
            renderActions(payout)
          ) : (
            <>
              <span className="block break-words">{payoutDetails(payout)}</span>
              <span className="block text-xs mt-1">
                {formatDateTime(payout.processedAt)}
                {payout.processedBy?.name ? ` · par ${payout.processedBy.name}` : ""}
              </span>
            </>
          )}
        </td>
      </tr>
    ));
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">Demandes de retrait</h1>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6]">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <select
            aria-label="Nombre de demandes par page"
            value={parPage}
            onChange={(e) => {
              setParPage(parseInt(e.target.value, 10));
              setPage(1);
            }}
            className={inputClass}
          >
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrer par statut"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            {FILTERS.map((filter) => (
              <option key={filter.value || "all"} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        {status === "pending" && (
          <p className="text-sm mt-4">
            Versez le montant par virement Stripe si le vendeur a relié un compte prêt. Sinon, payez-le vous-même
            (mobile money, virement bancaire) puis indiquez la référence de la transaction.
          </p>
        )}

        <div className="relative overflow-x-auto mt-4">
          <table className="w-full text-left text-sm">
            <thead className="uppercase border-b border-slate-700">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3 whitespace-nowrap">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{renderRows()}</tbody>
          </table>
        </div>

        {totalPayout > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination pageNumber={page} setpageNumber={setPage} totalItem={totalPayout} parPage={parPage} showItem={3} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={dialog?.type === "stripe"}
        title="Confirmer le virement Stripe ?"
        message={`${amountFor} sera viré immédiatement sur son compte Stripe. Cette opération ne peut pas être annulée depuis le dashboard.`}
        confirmLabel="Virer"
        tone="primary"
        loading={Boolean(busy)}
        onConfirm={() => run(pay_with_stripe(target._id), "Virement Stripe effectué")}
        onCancel={closeDialog}
      />
      <FormDialog
        open={dialog?.type === "manual"}
        title="Paiement manuel"
        message={`Payez d'abord ${amountFor} (mobile money, virement…), puis indiquez la référence de la transaction. Elle sera visible par le vendeur.`}
        label="Référence du paiement"
        placeholder="Exemple : Wave TX-778899"
        minLength={3}
        maxLength={100}
        confirmLabel="Marquer versée"
        loading={Boolean(busy)}
        onSubmit={(reference) => run(pay_manually({ id: target._id, reference }), "Demande marquée comme versée")}
        onCancel={closeDialog}
      />
      <FormDialog
        open={dialog?.type === "reject"}
        title="Refuser la demande"
        message={
          target
            ? `La demande de ${formatMoney(target.amount)} (${sellerLabel(target)}) sera refusée et le montant redeviendra disponible pour le vendeur.`
            : ""
        }
        label="Motif du refus (visible par le vendeur)"
        multiline
        minLength={5}
        maxLength={300}
        confirmLabel="Refuser"
        tone="danger"
        loading={Boolean(busy)}
        onSubmit={(reason) => run(reject_payout({ id: target._id, reason }), "Demande refusée")}
        onCancel={closeDialog}
      />
    </div>
  );
};

export default PaymentRequest;
