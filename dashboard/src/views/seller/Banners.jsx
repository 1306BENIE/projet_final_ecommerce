import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { PropagateLoader } from "react-spinners";
import api from "../../api/api";
import ConfirmDialog from "../components/ConfirmDialog";
import StatusBadge from "../components/StatusBadge";
import ProductPicker from "../components/ProductPicker";
import BannerImageField from "../components/BannerImageField";
import {
  add_seller_banner,
  delete_seller_banner,
  get_seller_banners,
  update_seller_banner,
} from "../../store/Reducers/bannerReducer";
import { BANNER_LIMITS, BANNER_STATUS, diffusionLabel, targetUrl } from "../../utils/bannerStatus";
import { formatDateTime } from "../../utils/orderStatus";
import { OverrideStyle } from "../../utils/utils";

const EMPTY_FORM = { title: "", product: null, image: null };
const inputClass =
  "w-full px-4 py-2 focus:border-indigo-300 outline-none bg-[#6a5fdf] border border-slate-700 rounded-md text-[#d0d2d6]";

// Recherche parmi SES produits (le serveur filtre sur la session).
const loadOwnProducts = async (search) => {
  const { data } = await api.get("/products-get", { params: { page: 1, parPage: 10, searchValue: search || undefined } });
  return data.products.map((p) => ({ _id: p._id, name: p.name, hint: [p.brand, p.categoryId?.name].filter(Boolean).join(" · ") }));
};

// Vérifie le formulaire. Renvoie { error } ou { fields } (format de l'API).
const toPayload = (form, editing) => {
  const title = form.title.trim();
  if (title.length < BANNER_LIMITS.TITLE_MIN) return { error: `Le titre : au moins ${BANNER_LIMITS.TITLE_MIN} caractères` };
  if (!form.product) return { error: "Choisissez le produit mis en avant" };
  if (!editing && !form.image) return { error: "Choisissez une image" };
  return { fields: { title, productId: form.product._id, image: form.image || undefined } };
};

// Bannières de la boutique : le vendeur propose une bannière vers un de ses
// produits ; elle apparaît sur l'accueil de la boutique après validation.
const Banners = () => {
  const dispatch = useDispatch();
  const { seller, busy } = useSelector((state) => state.banner);
  const { banners, loaded, loading, error, open, openMax } = seller;
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null); // bannière en cours de modification
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const titleRef = useRef(null);

  useEffect(() => {
    dispatch(get_seller_banners());
  }, [dispatch]);

  const reset = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setFormError("");
  };

  const startEdit = (banner) => {
    setEditing(banner);
    setForm({
      title: banner.title,
      product: banner.target.productId ? { _id: banner.target.productId._id, name: banner.target.productId.name } : null,
      image: null,
    });
    setFormError("");
    titleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    titleRef.current?.focus({ preventScroll: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    const { error: problem, fields } = toPayload(form, editing);
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError("");
    try {
      const data = await dispatch(
        editing ? update_seller_banner({ id: editing._id, ...fields }) : add_seller_banner(fields)
      ).unwrap();
      toast.success(data.message);
      reset();
    } catch (err) {
      setFormError(err?.error || "Envoi impossible, veuillez réessayer");
    }
  };

  const confirmDelete = async () => {
    try {
      const data = await dispatch(delete_seller_banner(toDelete._id)).unwrap();
      toast.success(data.message);
      if (editing?._id === toDelete._id) reset();
    } catch (err) {
      toast.error(err?.error || "Suppression impossible");
    } finally {
      setToDelete(null);
    }
  };

  const closeDelete = useCallback(() => setToDelete(null), []);

  const saving = busy === "save" || (editing && busy === editing._id);
  const full = !editing && open >= openMax;

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">Bannières de la boutique</h1>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)] gap-5">
        <section aria-labelledby="banner-form-title" className="p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6] h-fit">
          <h2 id="banner-form-title" className="text-lg font-semibold mb-1">
            {editing ? "Modifier la bannière" : "Proposer une bannière"}
          </h2>
          <p className="text-sm mb-4">
            Mettez un de vos produits en avant sur l'accueil de la boutique. Chaque bannière est vérifiée par
            l'administrateur avant d'être diffusée ; une modification la renvoie en vérification.
          </p>
          <p role="status" className="text-sm font-semibold mb-4">
            {open} / {openMax} bannière{openMax > 1 ? "s" : ""} en attente ou diffusée{open > 1 ? "s" : ""}
          </p>

          {full ? (
            <p className="text-sm bg-[#5b51c9] rounded-md p-3">
              Vous avez atteint la limite. Supprimez une bannière (ou attendez un refus) pour en proposer une autre.
            </p>
          ) : (
            <form noValidate onSubmit={submit} className="flex flex-col gap-4">
              <div>
                <label htmlFor="banner-title" className="block text-sm font-semibold mb-1">
                  Titre (lu par les lecteurs d'écran, sert de texte alternatif)
                </label>
                <input
                  id="banner-title"
                  ref={titleRef}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  maxLength={BANNER_LIMITS.TITLE_MAX}
                  disabled={saving}
                  placeholder="Exemple : -30 % sur les sacs en cuir"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="banner-product" className="block text-sm font-semibold mb-1">
                  Produit mis en avant
                </label>
                <ProductPicker
                  id="banner-product"
                  value={form.product}
                  onChange={(product) => setForm({ ...form, product })}
                  loadOptions={loadOwnProducts}
                  disabled={saving}
                />
              </div>
              <BannerImageField
                currentUrl={editing?.imageUrl}
                file={form.image}
                onChange={(image) => setForm({ ...form, image })}
                disabled={saving}
                required={!editing}
              />
              {formError && (
                <p role="alert" className="text-sm font-semibold text-yellow-200">
                  {formError}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-w-[180px] bg-red-500 hover:shadow-red-500/40 hover:shadow-md text-white rounded-md px-5 py-2 font-medium disabled:opacity-70"
                >
                  {saving ? (
                    <PropagateLoader color="#fff" size={8} cssOverride={OverrideStyle} />
                  ) : editing ? (
                    "Enregistrer et renvoyer"
                  ) : (
                    "Envoyer pour validation"
                  )}
                </button>
                {editing && (
                  <button type="button" onClick={reset} disabled={saving} className="underline font-medium">
                    Annuler la modification
                  </button>
                )}
              </div>
            </form>
          )}
        </section>

        <section aria-labelledby="banner-list-title" className="p-4 bg-[#6a5fdf] rounded-md text-[#d0d2d6]">
          <h2 id="banner-list-title" className="text-lg font-semibold mb-4">
            Mes bannières
          </h2>
          {error && banners.length === 0 && (
            <div role="alert">
              <p className="mb-2">{error}</p>
              <button type="button" onClick={() => dispatch(get_seller_banners())} className="underline font-semibold">
                Réessayer
              </button>
            </div>
          )}
          {!error && !loaded && loading && <p role="status">Chargement de vos bannières…</p>}
          {loaded && banners.length === 0 && <p>Aucune bannière pour l'instant.</p>}

          <ul className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {banners.map((banner) => {
              const link = targetUrl(banner);
              const locked = Boolean(busy);
              return (
                <li key={banner._id} className="bg-[#5b51c9] rounded-md overflow-hidden flex flex-col">
                  <img src={banner.imageUrl} alt={banner.title} className="w-full aspect-[8/3] object-cover" loading="lazy" />
                  <div className="p-3 flex flex-col gap-1 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold break-words">{banner.title}</h3>
                      <StatusBadge statuses={BANNER_STATUS} status={banner.status} />
                    </div>
                    <p className="text-sm">
                      Produit :{" "}
                      {link ? (
                        <a href={link} target="_blank" rel="noreferrer" className="underline">
                          {banner.target.productId.name}
                          <span className="sr-only"> (ouvre la boutique dans un nouvel onglet)</span>
                        </a>
                      ) : (
                        "supprimé"
                      )}
                    </p>
                    {banner.status === "approved" && <p className="text-sm">{diffusionLabel(banner)}</p>}
                    {banner.status === "pending" && <p className="text-sm">En attente de vérification par l'administrateur.</p>}
                    {banner.status === "rejected" && (
                      <p className="text-sm text-yellow-200 font-semibold">Motif du refus : {banner.rejectionReason}</p>
                    )}
                    <p className="text-xs mt-auto pt-2">Mise à jour le {formatDateTime(banner.updatedAt)}</p>
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => startEdit(banner)}
                        disabled={locked}
                        aria-label={`Modifier la bannière « ${banner.title} »`}
                        className="px-3 py-1 rounded bg-yellow-500 text-black text-sm font-medium disabled:opacity-50"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setToDelete(banner)}
                        disabled={locked}
                        aria-label={`Supprimer la bannière « ${banner.title} »`}
                        className="px-3 py-1 rounded bg-red-600 text-white text-sm font-medium disabled:opacity-50"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Supprimer cette bannière ?"
        message={toDelete ? `« ${toDelete.title} » sera supprimée${toDelete.status === "approved" ? " et retirée de l'accueil" : ""}.` : ""}
        confirmLabel="Supprimer"
        loading={Boolean(busy)}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      />
    </div>
  );
};

export default Banners;
