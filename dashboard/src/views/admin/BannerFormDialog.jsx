import React, { useEffect, useId, useState } from "react";
import { PropagateLoader } from "react-spinners";
import api from "../../api/api";
import ModalShell from "../components/ModalShell";
import ProductPicker from "../components/ProductPicker";
import BannerImageField from "../components/BannerImageField";
import ScheduleFields, { EMPTY_SCHEDULE, scheduleOf, toSchedulePayload } from "../components/ScheduleFields";
import { BANNER_LIMITS } from "../../utils/bannerStatus";
import { OverrideStyle } from "../../utils/utils";

const TARGETS = [
  { value: "product", label: "Un produit" },
  { value: "category", label: "Une catégorie" },
  { value: "catalog", label: "Tout le catalogue" },
];

const CATEGORY_LABELS = {
  placeholder: "-- Choisir une catégorie --",
  search: "Rechercher une catégorie",
  searchHint: "Rechercher…",
  list: "Catégories",
  none: "Aucune catégorie disponible",
  noMatch: "Aucune catégorie ne correspond à",
  error: "Impossible de charger les catégories",
};

const fieldClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 focus:border-[#6a5fdf] focus:outline-none focus:ring-2 focus:ring-[#6a5fdf]/30";

// Produits visibles dans la boutique (vitrine publique) : inutile de mettre en
// avant un produit que les clients ne peuvent pas voir.
const loadShopProducts = async (search) => {
  const { data } = await api.get("/home/products", { params: { q: search || undefined, parPage: 10 } });
  return data.products.map((p) => ({ _id: p._id, name: p.name, hint: [p.shop?.name, p.category?.name].filter(Boolean).join(" · ") }));
};

const loadCategories = async (search) => {
  const { data } = await api.get("/category-get", { params: { page: 1, parPage: 20, searchValue: search || undefined } });
  return data.categorys.map((c) => ({ _id: c._id, name: c.name }));
};

const formOf = (banner) => ({
  title: banner?.title || "",
  kind: banner?.target.kind || "product",
  product: banner?.target.productId ? { _id: banner.target.productId._id, name: banner.target.productId.name } : null,
  category: banner?.target.categoryId ? { _id: banner.target.categoryId._id, name: banner.target.categoryId.name } : null,
  image: null,
  schedule: banner ? scheduleOf(banner) : EMPTY_SCHEDULE,
});

// Vérifie le formulaire. Renvoie { error } ou { fields } (format de l'API).
const toPayload = (form, editing) => {
  const title = form.title.trim();
  if (title.length < BANNER_LIMITS.TITLE_MIN) return { error: `Le titre : au moins ${BANNER_LIMITS.TITLE_MIN} caractères` };
  if (form.kind === "product" && !form.product) return { error: "Choisissez le produit mis en avant" };
  if (form.kind === "category" && !form.category) return { error: "Choisissez la catégorie mise en avant" };
  if (!editing && !form.image) return { error: "Choisissez une image" };
  const { error, schedule } = toSchedulePayload(form.schedule);
  if (error) return { error };
  return {
    fields: {
      title,
      targetKind: form.kind,
      productId: form.kind === "product" ? form.product._id : undefined,
      categoryId: form.kind === "category" ? form.category._id : undefined,
      position: schedule.position,
      startsOn: schedule.startsOn || "",
      endsOn: schedule.endsOn || "",
      image: form.image || undefined,
    },
  };
};

// Création ou modification d'une bannière de l'administration (diffusée sans
// validation, selon ses dates). banner : null pour une création.
const BannerFormDialog = ({ open, banner, loading, onSubmit, onClose }) => {
  const id = useId();
  const [form, setForm] = useState(formOf(null));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(formOf(banner));
    setError("");
  }, [open, banner]);

  const submit = async (e) => {
    e.preventDefault();
    const { error: problem, fields } = toPayload(form, banner);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    const failure = await onSubmit(fields);
    if (failure) setError(failure);
  };

  return (
    <ModalShell
      open={open}
      title={banner ? "Modifier la bannière" : "Nouvelle bannière"}
      description="Les bannières de l'administration sont diffusées sans validation, dans l'ordre et pendant les dates choisis."
      loading={loading}
      onClose={onClose}
      maxWidth="max-w-[640px]"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor={`${id}-title`} className="mb-1 block text-sm font-semibold">
            Titre (sert aussi de texte alternatif)
          </label>
          <input
            id={`${id}-title`}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            maxLength={BANNER_LIMITS.TITLE_MAX}
            disabled={loading}
            className={fieldClass}
          />
        </div>

        <fieldset disabled={loading}>
          <legend className="mb-1 block text-sm font-semibold">Destination du clic</legend>
          <div className="flex flex-wrap gap-4">
            {TARGETS.map((target) => (
              <label key={target.value} className="inline-flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`${id}-kind`}
                  value={target.value}
                  checked={form.kind === target.value}
                  onChange={() => setForm({ ...form, kind: target.value })}
                />
                {target.label}
              </label>
            ))}
          </div>
        </fieldset>

        {form.kind === "product" && (
          <div>
            <label htmlFor={`${id}-product`} className="mb-1 block text-sm font-semibold">
              Produit
            </label>
            <ProductPicker
              id={`${id}-product`}
              tone="light"
              value={form.product}
              onChange={(product) => setForm({ ...form, product })}
              loadOptions={loadShopProducts}
              disabled={loading}
            />
          </div>
        )}
        {form.kind === "category" && (
          <div>
            <label htmlFor={`${id}-category`} className="mb-1 block text-sm font-semibold">
              Catégorie
            </label>
            <ProductPicker
              id={`${id}-category`}
              tone="light"
              labels={CATEGORY_LABELS}
              value={form.category}
              onChange={(category) => setForm({ ...form, category })}
              loadOptions={loadCategories}
              disabled={loading}
            />
          </div>
        )}

        <BannerImageField
          tone="light"
          currentUrl={banner?.imageUrl}
          file={form.image}
          onChange={(image) => setForm({ ...form, image })}
          disabled={loading}
          required={!banner}
        />

        <ScheduleFields value={form.schedule} onChange={(schedule) => setForm({ ...form, schedule })} disabled={loading} />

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
            className="min-w-[130px] rounded-md bg-[#6a5fdf] px-4 py-2 font-medium text-white hover:bg-[#574bd2] disabled:opacity-70"
          >
            {loading ? <PropagateLoader color="#FFF" size={8} cssOverride={OverrideStyle} /> : banner ? "Enregistrer" : "Publier"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export default BannerFormDialog;
