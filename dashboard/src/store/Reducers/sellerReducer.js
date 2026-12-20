import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// Gestion des vendeurs par l'admin. Chaque écran consomme le résultat de
// l'action qu'il lance (dispatch(action).unwrap()).

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
});

const request = (type, call) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      const { data } = await call(arg);
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  });

// LISTE par statut : pending (demandes), active, deactive
export const get_sellers = request("seller/get_sellers", ({ status, page, parPage, searchValue }) =>
  api.get("/admin/sellers", { params: { status, page, parPage, searchValue } })
);

export const get_seller = request("seller/get_seller", (id) => api.get(`/admin/seller/${id}`));

// DÉCISION de l'admin : { id, status: "active" | "deactive", reason }
export const update_seller_status = request("seller/update_seller_status", ({ id, status, reason }) =>
  api.put(`/admin/seller/${id}/status`, { status, reason: reason || undefined })
);

export const sellerReducer = createSlice({
  name: "seller",
  initialState: {
    sellers: [],
    totalSeller: 0,
    listLoading: false,
    listError: "",
    listRequestId: null, // une réponse de liste arrivée en retard est ignorée
    listStatus: null, // statut de la liste affichée
    seller: null,
    sellerLoading: false,
    sellerError: "",
    statusSaving: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_sellers.pending, (state, { meta }) => {
        // Changement de page (demandes → actifs...) : l'ancienne liste ne doit
        // pas s'afficher sous le nouveau titre pendant le chargement.
        if (meta.arg.status !== state.listStatus) {
          state.sellers = [];
          state.totalSeller = 0;
          state.listStatus = meta.arg.status;
        }
        state.listLoading = true;
        state.listError = "";
        state.listRequestId = meta.requestId;
      })
      .addCase(get_sellers.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.listRequestId) return;
        state.listLoading = false;
        state.sellers = payload.sellers;
        state.totalSeller = payload.totalSeller;
      })
      .addCase(get_sellers.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.listRequestId) return;
        state.listLoading = false;
        state.listError = payload?.error || "Impossible de charger les vendeurs";
      })

      .addCase(get_seller.pending, (state) => {
        state.seller = null;
        state.sellerLoading = true;
        state.sellerError = "";
      })
      .addCase(get_seller.fulfilled, (state, { payload }) => {
        state.sellerLoading = false;
        state.seller = payload.seller;
      })
      .addCase(get_seller.rejected, (state, { payload }) => {
        state.sellerLoading = false;
        state.sellerError = payload?.error || "Impossible de charger le vendeur";
      })

      .addCase(update_seller_status.pending, (state) => {
        state.statusSaving = true;
      })
      .addCase(update_seller_status.fulfilled, (state, { payload }) => {
        state.statusSaving = false;
        state.seller = payload.seller;
      })
      .addCase(update_seller_status.rejected, (state) => {
        state.statusSaving = false;
      });
  },
});

export default sellerReducer.reducer;
