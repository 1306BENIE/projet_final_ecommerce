import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { PropagateLoader } from "react-spinners";
import Pagination from "../Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import FormDialog from "../components/FormDialog";
import ModalShell from "../components/ModalShell";
import StatusBadge from "../components/StatusBadge";
import ScheduleFields, { scheduleOf, toSchedulePayload } from "../components/ScheduleFields";
import BannerFormDialog from "./BannerFormDialog";
import {
  add_admin_banner,
  approve_banner,
  delete_admin_banner,
  get_admin_banners,
  reject_banner,
  schedule_banner,
  update_admin_banner,
} from "../../store/Reducers/bannerReducer";
import { BANNER_LIMITS, BANNER_STATUS, diffusionLabel, targetLabel, targetUrl } from "../../utils/bannerStatus";
import { formatDateTime } from "../../utils/orderStatus";
import { OverrideStyle } from "../../utils/utils";

const FILTERS = [
  { value: "pending", label: "En attente" },
  { value: "approved", label: "Approuvées" },
  { value: "rejected", label: "Refusées" },
  { value: "", label: "Toutes" },
];
const actionClass = "px-3 py-1 rounded text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50";

const authorOf = (banner) =>
  banner.author === "admin" ? "Administration" : banner.sellerId?.shopInfo?.shopName || banner.sellerId?.name || "Vendeur supprimé";

const Destination = ({ banner }) => {
  const url = targetUrl(banner);
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" className="underline">
      {targetLabel(banner)}
      <span className="sr-only"> (ouvre la boutique dans un nouvel onglet)</span>
    </a>
  ) : (
    <span>{targetLabel(banner)}</span>
  );
};

// Examen d'une proposition : aperçu en grand, ordre et dates, puis approbation
// de CETTE révision (refusée par le serveur si le vendeur l'a modifiée entre-temps).
const ReviewDialog = ({ banner, loading, onApprove, onReject, onClose }) => {
  const [schedule, setSchedule] = useState(scheduleOf(null));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!banner) return;
    setSchedule(scheduleOf(banner));
    setError("");
  }, [banner]);

  const approve = async (e) => {
    e.preventDefault();
    const { error: problem, schedule: payload } = toSchedulePayload(schedule);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    const failure = await onApprove(payload);
    if (failure) setError(failure);
  };

  return (
    <ModalShell
      open={Boolean(banner)}
      title="Examiner la bannière"
      description={banner ? `Proposée par ${authorOf(banner)} le ${formatDateTime(banner.createdAt)}.` : ""}
      loading={loading}
      onClose={onClose}
      maxWidth="max-w-[720px]"
    >
      {banner && (
        <form noValidate onSubmit={approve} className="flex flex-col gap-4">
          <img src={banner.imageUrl} alt={banner.title} className="w-full aspect-[8/3] object-cover rounded-md border border-slate-200" />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="font-semibold">Titre</dt>
            <dd className="break-words">{banner.title}</dd>
            <dt className="font-semibold">Destination</dt>
            <dd>
              <Destination banner={banner} />
            </dd>
          </dl>
          <p className="text-sm text-[#4b5563]">
            Vérifiez que l'image est nette, sans contenu trompeur, et que le titre décrit bien la bannière (il est lu
            par les lecteurs d'écran).
          </p>
          <ScheduleFields value={schedule} onChange={setSchedule} disabled={loading} />
          {error && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={onReject}
              disabled={loading}
              className="rounded-md bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              Refuser…
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-w-[120px] rounded-md bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-70"
            >
              {loading ? <PropagateLoader color="#FFF" size={8} cssOverride={OverrideStyle} /> : "Approuver"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
};

// Ordre et dates d'une bannière déjà approuvée.
const ScheduleDialog = ({ banner, loading, onSubmit, onClose }) => {
  const [schedule, setSchedule] = useState(scheduleOf(null));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!banner) return;
    setSchedule(scheduleOf(banner));
    setError("");
  }, [banner]);

  const submit = async (e) => {
    e.preventDefault();
    const { error: problem, schedule: payload } = toSchedulePayload(schedule);
    if (problem) {
      setError(problem);
      return;
    }
    const failure = await onSubmit(payload);
    if (failure) setError(failure);
  };

  return (
    <ModalShell
      open={Boolean(banner)}
      title="Programmer la diffusion"
      description={banner ? `« ${banner.title} »` : ""}
      loading={loading}
      onClose={onClose}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <ScheduleFields value={schedule} onChange={setSchedule} disabled={loading} />
        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="min-w-[120px] rounded-md bg-[#6a5fdf] px-4 py-2 font-medium text-white hover:bg-[#574bd2] disabled:opacity-70"
          >
            {loading ? <PropagateLoader color="#FFF" size={8} cssOverride={OverrideStyle} /> : "Enregistrer"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// Bannières de l'accueil de la boutique : propositions des vendeurs à valider,
// programmation, bannières de l'administration.
const Banners = () => {
  const dispatch = useDispatch();
  const { admin, busy } = useSelector((state) => state.banner);
  const { banners, totalBanner, counts, loading, error } = admin;
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const parPage = 10;
  const [reloadKey, setReloadKey] = useState(0);
  // { type: "review" | "reject" | "schedule" | "edit" | "create" | "delete", banner }
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    dispatch(get_admin_banners({ status, page, parPage }));
  }, [dispatch, status, page, reloadKey]);

  const closeDialog = useCallback(() => setDialog(null), []);
  const reload = () => {
    if (banners.length === 1 && page > 1) setPage((p) => p - 1);
    else setReloadKey((k) => k + 1);
  };

  // Exécute une action ; renvoie le message d'erreur (affiché dans la fenêtre) ou null.
  const run = async (action) => {
    try {
      const data = await dispatch(action).unwrap();
      toast.success(data.message);
      setDialog(null);
      reload();
      return null;
    } catch (err) {
      // Bannière modifiée ou traitée entre-temps : la liste est rechargée.
      if (err?.status === 409 || err?.status === 404) setReloadKey((k) => k + 1);
      return err?.error || "Action impossible, veuillez réessayer";
    }
  };

  const runFromDialog = async (action) => {
    const failure = await run(action);
    if (failure) toast.error(failure);
  };

  const target = dialog?.banner;
  const saving = Boolean(busy);

  const renderActions = (banner) => {
    const label = `« ${banner.title} »`;
    const own = banner.author === "admin";
    return (
      <div className="flex flex-wrap gap-2">
        {banner.status === "pending" && (
          <button
            type="button"
            onClick={() => setDialog({ type: "review", banner })}
            disabled={saving}
            aria-label={`Examiner la bannière ${label}`}
            className={`${actionClass} bg-indigo-800 text-white`}
          >
            Examiner
          </button>
        )}
        {banner.status === "approved" && (
          <button
            type="button"
            onClick={() => setDialog({ type: "schedule", banner })}
            disabled={saving}
            aria-label={`Programmer la bannière ${label}`}
            className={`${actionClass} bg-indigo-800 text-white`}
          >
            Programmer
          </button>
        )}
        {own && (
          <button
            type="button"
            onClick={() => setDialog({ type: "edit", banner })}
            disabled={saving}
            aria-label={`Modifier la bannière ${label}`}
            className={`${actionClass} bg-yellow-500 text-black`}
          >
            Modifier
          </button>
        )}
        {!own && banner.status === "approved" && (
          <button
            type="button"
            onClick={() => setDialog({ type: "reject", banner })}
            disabled={saving}
            aria-label={`Retirer la bannière ${label}`}
            className={`${actionClass} bg-orange-600 text-white`}
          >
            Retirer
          </button>
        )}
        <button
          type="button"
          onClick={() => setDialog({ type: "delete", banner })}
          disabled={saving}
          aria-label={`Supprimer la bannière ${label}`}
          className={`${actionClass} bg-red-600 text-white`}
        >
          Supprimer
        </button>
      </div>
    );
  };

  const renderList = () => {
    if (error && banners.length === 0) {
      return (
        <div role="alert" className="py-6 text-center">
          <p className="mb-2">{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="underline font-semibold">
            Réessayer
          </button>
        </div>
      );
    }
    if (loading && banners.length === 0) return <p className="py-6 text-center">Chargement des bannières…</p>;
    if (banners.length === 0) {
      return <p className="py-6 text-center">{status === "pending" ? "Aucune bannière à examiner" : "Aucune bannière"}</p>;
    }
    return (
      <ul className={`flex flex-col gap-4 ${loading ? "opacity-60" : ""}`}>
        {banners.map((banner) => (
          <li key={banner._id} className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] gap-4 bg-[#5b51c9] rounded-md p-3">
            <img src={banner.imageUrl} alt={banner.title} loading="lazy" className="w-full aspect-[8/3] object-cover rounded" />
            <div className="flex flex-col gap-1 text-sm min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold break-words">{banner.title}</h3>
                <StatusBadge statuses={BANNER_STATUS} status={banner.status} />
              </div>
              <p>
                Par{" "}
                {banner.author === "seller" && banner.sellerId ? (
                  <Link to={`/admin/dashboard/seller/details/${banner.sellerId._id}`} className="underline font-semibold">
                    {authorOf(banner)}
                  </Link>
                ) : (
                  <span className="font-semibold">{authorOf(banner)}</span>
                )}
                {banner.author === "seller" && banner.sellerId?.status && banner.sellerId.status !== "active" && (
                  <span className="ml-2 text-yellow-200">(compte vendeur non actif : bannière masquée)</span>
                )}
              </p>
              <p>
                Destination : <Destination banner={banner} />
              </p>
              {banner.status === "approved" && (
                <p>
                  {diffusionLabel(banner)} · ordre {banner.position}
                </p>
              )}
              {banner.status === "rejected" && <p className="text-yellow-200">Motif : {banner.rejectionReason}</p>}
              <p className="text-xs">
                {banner.status === "pending"
                  ? `Proposée le ${formatDateTime(banner.updatedAt)}${banner.revision > 1 ? ` (version ${banner.revision})` : ""}`
                  : `Traitée le ${formatDateTime(banner.reviewedAt)}${banner.reviewedBy?.name ? ` par ${banner.reviewedBy.name}` : ""}`}
              </p>
              <div className="pt-2">{renderActions(banner)}</div>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="px-2 lg:px-7 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h1 className="text-[20px] font-bold">Bannières de l'accueil</h1>
        <button
          type="button"
          onClick={() => setDialog({ type: "create", banner: null })}
          className="bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md px-4 py-2 font-medium"
        >
          Nouvelle bannière
        </button>
      </div>
      <div className="w-full p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6]">
        <div role="group" aria-label="Filtrer par statut" className="flex flex-wrap gap-2 mb-4">
          {FILTERS.map((filter) => {
            const count = filter.value ? counts[filter.value] : null;
            const active = status === filter.value;
            return (
              <button
                key={filter.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatus(filter.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-sm font-medium border ${
                  active ? "bg-white text-[#3f36a8] border-white" : "border-slate-300/60 hover:bg-[#5b51c9]"
                }`}
              >
                {filter.label}
                {count !== null && ` (${count})`}
              </button>
            );
          })}
        </div>
        <p className="text-sm mb-4">
          Le carrousel de la boutique montre au plus 6 bannières approuvées et en ligne, par ordre croissant. Une
          bannière dont la destination n'est plus visible (vendeur suspendu, produit ou catégorie supprimés) est masquée.
        </p>

        {renderList()}

        {totalBanner > parPage && (
          <div className="w-full flex justify-end mt-4">
            <Pagination pageNumber={page} setpageNumber={setPage} totalItem={totalBanner} parPage={parPage} showItem={3} />
          </div>
        )}
      </div>

      <ReviewDialog
        banner={dialog?.type === "review" ? target : null}
        loading={saving}
        onApprove={(schedule) => run(approve_banner({ id: target._id, revision: target.revision, ...schedule }))}
        onReject={() => setDialog({ type: "reject", banner: target })}
        onClose={closeDialog}
      />
      <ScheduleDialog
        banner={dialog?.type === "schedule" ? target : null}
        loading={saving}
        onSubmit={(schedule) => run(schedule_banner({ id: target._id, ...schedule }))}
        onClose={closeDialog}
      />
      <BannerFormDialog
        open={dialog?.type === "create" || dialog?.type === "edit"}
        banner={dialog?.type === "edit" ? target : null}
        loading={saving}
        onSubmit={(fields) => run(target ? update_admin_banner({ id: target._id, ...fields }) : add_admin_banner(fields))}
        onClose={closeDialog}
      />
      <FormDialog
        open={dialog?.type === "reject"}
        title={target?.status === "approved" ? "Retirer la bannière" : "Refuser la bannière"}
        message={target ? `« ${target.title} » (${authorOf(target)}) ne sera pas diffusée. Le vendeur verra le motif et pourra la corriger.` : ""}
        label="Motif (visible par le vendeur)"
        multiline
        minLength={BANNER_LIMITS.REASON_MIN}
        maxLength={BANNER_LIMITS.REASON_MAX}
        confirmLabel={target?.status === "approved" ? "Retirer" : "Refuser"}
        tone="danger"
        loading={saving}
        onSubmit={(reason) => runFromDialog(reject_banner({ id: target._id, reason }))}
        onCancel={closeDialog}
      />
      <ConfirmDialog
        open={dialog?.type === "delete"}
        title="Supprimer cette bannière ?"
        message={target ? `« ${target.title} » et son image seront supprimées définitivement.` : ""}
        confirmLabel="Supprimer"
        loading={saving}
        onConfirm={() => runFromDialog(delete_admin_banner(target._id))}
        onCancel={closeDialog}
      />
    </div>
  );
};

export default Banners;
