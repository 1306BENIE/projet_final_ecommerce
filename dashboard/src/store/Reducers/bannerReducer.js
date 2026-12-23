import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";
import { logout } from "./authReducer";

// Bannières du carrousel de la boutique.
// - Vendeur : propose des bannières vers ses produits, suit leur validation.
// - Admin : approuve (révision précise, ordre, dates), refuse, programme,
//   crée ses propres bannières.

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
  status: error.response?.status ?? 0,
});

const thunk = (type, request) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      const { data } = await request(arg);
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  });

// Formulaire multipart : champs texte (les valeurs vides sont envoyées vides,
// le serveur les comprend comme « sans limite ») et image facultative.
const toFormData = ({ image, ...fields }) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) form.append(key, String(value));
  }
  if (image) form.append("image", image);
  return form;
};

// --- Vendeur ---
export const get_seller_banners = thunk("banner/get_seller_banners", () => api.get("/seller/banners"));
export const add_seller_banner = thunk("banner/add_seller_banner", (fields) =>
  api.post("/seller/banners", toFormData(fields))
);
export const update_seller_banner = thunk("banner/update_seller_banner", ({ id, ...fields }) =>
  api.put(`/seller/banners/${id}`, toFormData(fields))
);
export const delete_seller_banner = thunk("banner/delete_seller_banner", (id) => api.delete(`/seller/banners/${id}`));

// --- Admin ---
export const get_admin_banners = thunk("banner/get_admin_banners", ({ status, page, parPage }) =>
  api.get("/admin/banners", { params: { status: status || undefined, page, parPage } })
);
export const add_admin_banner = thunk("banner/add_admin_banner", (fields) => api.post("/admin/banners", toFormData(fields)));
export const update_admin_banner = thunk("banner/update_admin_banner", ({ id, ...fields }) =>
  api.put(`/admin/banners/${id}`, toFormData(fields))
);
export const approve_banner = thunk("banner/approve_banner", ({ id, ...schedule }) =>
  api.post(`/admin/banners/${id}/approve`, schedule)
);
export const reject_banner = thunk("banner/reject_banner", ({ id, reason }) =>
  api.post(`/admin/banners/${id}/reject`, { reason })
);
export const schedule_banner = thunk("banner/schedule_banner", ({ id, ...schedule }) =>
  api.put(`/admin/banners/${id}/schedule`, schedule)
);
export const delete_admin_banner = thunk("banner/delete_admin_banner", (id) => api.delete(`/admin/banners/${id}`));

const freshState = () => ({
  seller: {
    loaded: false,
    loading: false,
    error: "",
    requestId: null, // une réponse arrivée en retard est ignorée
    banners: [],
    open: 0,
    openMax: 3,
  },
  admin: {
    loading: false,
    error: "",
    requestId: null,
    banners: [],
    totalBanner: 0,
    counts: { pending: 0, approved: 0, rejected: 0 },
  },
  // Action en cours : "save", ou l'identifiant de la bannière traitée.
  busy: null,
});

const SELLER_ACTIONS = [add_seller_banner, update_seller_banner, delete_seller_banner];
const ADMIN_ACTIONS = [add_admin_banner, update_admin_banner, approve_banner, reject_banner, schedule_banner, delete_admin_banner];
const ALL_ACTIONS = [...SELLER_ACTIONS, ...ADMIN_ACTIONS];

const countOpen = (banners) => banners.filter((b) => b.status !== "rejected").length;

export const bannerReducer = createSlice({
  name: "banner",
  initialState: freshState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_seller_banners.pending, (state, { meta }) => {
        state.seller.loading = true;
        state.seller.error = "";
        state.seller.requestId = meta.requestId;
      })
      .addCase(get_seller_banners.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.seller.requestId) return;
        state.seller = { ...state.seller, ...payload, loaded: true, loading: false };
      })
      .addCase(get_seller_banners.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.seller.requestId) return;
        state.seller.loading = false;
        state.seller.error = payload?.error || "Impossible de charger vos bannières";
      })
      // Le vendeur voit tout de suite le résultat, sans recharger la liste.
      .addCase(add_seller_banner.fulfilled, (state, { payload }) => {
        state.seller.banners.unshift(payload.banner);
        state.seller.open = countOpen(state.seller.banners);
      })
      .addCase(update_seller_banner.fulfilled, (state, { payload }) => {
        const index = state.seller.banners.findIndex((b) => b._id === payload.banner._id);
        if (index >= 0) state.seller.banners[index] = payload.banner;
        state.seller.open = countOpen(state.seller.banners);
      })
      .addCase(delete_seller_banner.fulfilled, (state, { payload }) => {
        state.seller.banners = state.seller.banners.filter((b) => b._id !== payload.bannerId);
        state.seller.open = countOpen(state.seller.banners);
      })

      .addCase(get_admin_banners.pending, (state, { meta }) => {
        state.admin.loading = true;
        state.admin.error = "";
        state.admin.requestId = meta.requestId;
      })
      .addCase(get_admin_banners.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.admin.requestId) return;
        state.admin = { ...state.admin, ...payload, loading: false };
      })
      .addCase(get_admin_banners.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.admin.requestId) return;
        state.admin.loading = false;
        state.admin.error = payload?.error || "Impossible de charger les bannières";
      })

      .addCase(logout.fulfilled, () => freshState())
      .addCase(logout.rejected, () => freshState());

    // Indicateur d'action en cours, commun à toutes les écritures.
    for (const action of ALL_ACTIONS) {
      builder.addMatcher(action.pending.match, (state, { meta }) => {
        state.busy = meta.arg?.id || (typeof meta.arg === "string" ? meta.arg : "save");
      });
      builder.addMatcher(
        (a) => action.fulfilled.match(a) || action.rejected.match(a),
        (state) => {
          state.busy = null;
        }
      );
    }
  },
});

export default bannerReducer.reducer;
