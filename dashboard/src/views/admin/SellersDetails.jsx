import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import ConfirmDialog from "../components/ConfirmDialog";
import { get_seller, update_seller_status } from "../../store/Reducers/sellerReducer";
import { DEFAULT_SELLER_AVATAR, SELLER_STATUS, formatDate, statusLabel } from "../../utils/sellerStatus";

const REASON_MIN = 5;
const REASON_MAX = 300;

const LIST_PATH = {
  pending: "/admin/dashboard/seller-request",
  active: "/admin/dashboard/sellers",
  deactive: "/admin/dashboard/deactive-sellers",
};

// Décisions possibles selon le statut actuel du vendeur.
const ACTIONS = {
  pending: [
    { status: "active", label: "Valider le vendeur", confirm: "Valider ce vendeur ? Il pourra publier des produits." },
    { status: "deactive", label: "Refuser la demande", confirm: "Refuser cette demande ? Le vendeur verra le motif." },
  ],
  active: [
    {
      status: "deactive",
      label: "Désactiver le vendeur",
      confirm: "Désactiver ce vendeur ? Il ne pourra plus gérer ses produits.",
    },
  ],
  deactive: [{ status: "active", label: "Réactiver le vendeur", confirm: "Réactiver ce vendeur ?" }],
};

const Field = ({ label, children }) => (
  <div className="flex gap-2">
    <span className="font-semibold">{label} :</span>
    <span>{children}</span>
  </div>
);

const Card = ({ title, children }) => (
  <div className="px-0 md:px-4 py-2">
    <h2 className="py-2 text-lg">{title}</h2>
    <div className="flex flex-col gap-2 p-4 rounded-md bg-[#9e97e9] text-sm text-[#000]">{children}</div>
  </div>
);

const SellersDetails = () => {
  const { sellerId } = useParams();
  const dispatch = useDispatch();
  const { seller, sellerLoading, sellerError, statusSaving } = useSelector((state) => state.seller);
  const [reloadKey, setReloadKey] = useState(0);
  const [reason, setReason] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    dispatch(get_seller(sellerId));
  }, [dispatch, sellerId, reloadKey]);

  const hasShop = Boolean(seller?.shopInfo?.shopName);

  const askConfirmation = (action) => {
    if (action.status === "deactive" && reason.trim().length < REASON_MIN) {
      toast.error(`Indiquez le motif (au moins ${REASON_MIN} caractères) : le vendeur le verra.`);
      return;
    }
    setPendingAction(action);
  };

  const confirmAction = async () => {
    const action = pendingAction;
    try {
      const { message } = await dispatch(
        update_seller_status({ id: sellerId, status: action.status, reason: reason.trim() })
      ).unwrap();
      toast.success(message);
      setReason("");
    } catch (err) {
      toast.error(err?.error || "Une erreur inattendue est survenue");
    } finally {
      setPendingAction(null);
    }
  };

  if (sellerError) {
    return (
      <div className="px-2 lg:px-7 pt-5">
        <div className="w-full p-6 bg-[#6a5fdf] rounded-md text-center text-[#d0d2d6]">
          <p className="mb-2">{sellerError}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        </div>
      </div>
    );
  }
  if (sellerLoading || !seller) {
    return (
      <div className="px-2 lg:px-7 pt-5">
        <div className="w-full p-6 bg-[#6a5fdf] rounded-md text-center text-[#d0d2d6]">Chargement du vendeur…</div>
      </div>
    );
  }

  const actions = ACTIONS[seller.status] || [];
  const needsReason = actions.some((a) => a.status === "deactive");

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="flex justify-between items-center mb-3">
        <h1 className="text-[20px] font-bold">Fiche du vendeur</h1>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            to={`/admin/dashboard/chat-seller/${seller._id}`}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2 font-semibold"
          >
            Contacter<span className="sr-only"> {seller.name}</span>
          </Link>
          <Link to={LIST_PATH[seller.status]} className="underline font-semibold">
            Retour à la liste
          </Link>
        </div>
      </div>

      <div className="w-full p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6]">
        <div className="w-full flex flex-wrap">
          <div className="w-full md:w-3/12 flex justify-center items-start py-3">
            <img
              className="w-[180px] h-[180px] object-cover rounded-md"
              src={seller.image || DEFAULT_SELLER_AVATAR}
              alt={seller.name}
            />
          </div>

          <div className="w-full md:w-4/12">
            <Card title="Informations">
              <Field label="Nom">{seller.name}</Field>
              <Field label="Email">{seller.email}</Field>
              <Field label="Inscrit le">{formatDate(seller.createdAt)}</Field>
              <Field label="Statut">
                <span className={`px-2 py-0.5 rounded text-xs ${SELLER_STATUS[seller.status]?.badge || ""}`}>
                  {statusLabel(seller.status)}
                </span>
              </Field>
              <Field label="Paiement">{seller.payment === "active" ? "Compte de paiement actif" : "Non configuré"}</Field>
              <Field label="Produits">{seller.productCount}</Field>
            </Card>
          </div>

          <div className="w-full md:w-5/12">
            <Card title="Boutique">
              {hasShop ? (
                <>
                  <Field label="Nom">{seller.shopInfo.shopName}</Field>
                  <Field label="Région">{seller.shopInfo.region}</Field>
                  <Field label="Ville">{seller.shopInfo.city}</Field>
                  <Field label="Commune">{seller.shopInfo.commune}</Field>
                </>
              ) : (
                <p>Le vendeur n'a pas encore renseigné sa boutique.</p>
              )}
            </Card>
            {seller.statusUpdatedAt && (
              <Card title="Dernière décision">
                <Field label="Le">{formatDate(seller.statusUpdatedAt)}</Field>
                <Field label="Par">{seller.statusUpdatedBy?.name || "—"}</Field>
                {seller.statusReason && <Field label="Motif">{seller.statusReason}</Field>}
              </Card>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-slate-500 pt-4">
          <h2 className="text-lg mb-2">Décision</h2>
          {needsReason && (
            <div className="flex flex-col gap-1 mb-3 max-w-[600px]">
              <label htmlFor="reason">Motif (obligatoire pour un refus ou une désactivation, visible par le vendeur)</label>
              <textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={REASON_MAX}
                rows={3}
                className="px-4 py-2 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md focus:border-indigo-300"
                placeholder="Exemple : informations de la boutique incomplètes"
              />
              <span className="text-xs self-end">
                {reason.length} / {REASON_MAX}
              </span>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {actions.map((action) => {
              const blocked = action.status === "active" && !hasShop;
              return (
                <button
                  key={action.status}
                  type="button"
                  disabled={statusSaving || blocked}
                  title={blocked ? "Le vendeur doit d'abord renseigner sa boutique" : undefined}
                  onClick={() => askConfirmation(action)}
                  className={`px-6 py-2 rounded-md text-white disabled:opacity-50 ${
                    action.status === "active" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {action.label}
                </button>
              );
            })}
          </div>
          {seller.status !== "active" && !hasShop && (
            <p className="text-xs mt-2">La validation sera possible quand le vendeur aura renseigné sa boutique.</p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.label || ""}
        message={pendingAction?.confirm || ""}
        confirmLabel="Confirmer"
        loading={statusSaving}
        onConfirm={confirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};

export default SellersDetails;
