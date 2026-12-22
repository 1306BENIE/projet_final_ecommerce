import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";
import { logout } from "./authReducer";

// Statistiques : rapport calculé par le serveur pour une période.
// scope "platform" → admin (toute la plateforme) ; "shop" → la boutique du vendeur.
// view : "overview" (accueil, 30 derniers jours) ou "analysis" (page Analyse,
// période choisie) — chaque écran garde son propre rapport.

const ENDPOINT = { platform: "/admin/analytics", shop: "/seller/analytics" };

export const get_analytics = createAsyncThunk(
  "analytics/get_analytics",
  async ({ scope, from, to, granularity }, { rejectWithValue }) => {
    try {
      const { data } = await api.get(ENDPOINT[scope], {
        params: { from: from || undefined, to: to || undefined, granularity: granularity || undefined },
      });
      return data;
    } catch (error) {
      return rejectWithValue({
        error: error.response?.data?.error || "Impossible de joindre le serveur",
        status: error.response?.status ?? 0,
      });
    }
  }
);

const freshView = () => ({
  report: null,
  loading: false,
  error: "",
  requestId: null, // une réponse arrivée en retard (ancienne période) est ignorée
});

const freshState = () => ({ overview: freshView(), analysis: freshView() });

export const analyticsReducer = createSlice({
  name: "analytics",
  initialState: freshState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_analytics.pending, (state, { meta }) => {
        const view = state[meta.arg.view];
        view.loading = true;
        view.error = "";
        view.requestId = meta.requestId;
        // Rapport d'un autre périmètre (changement de compte) : on ne le montre pas.
        if (view.report && view.report.scope !== meta.arg.scope) view.report = null;
      })
      .addCase(get_analytics.fulfilled, (state, { payload, meta }) => {
        const view = state[meta.arg.view];
        if (meta.requestId !== view.requestId) return;
        view.loading = false;
        view.report = payload;
      })
      .addCase(get_analytics.rejected, (state, { payload, meta }) => {
        const view = state[meta.arg.view];
        if (meta.requestId !== view.requestId) return;
        view.loading = false;
        view.error = payload?.error || "Impossible de charger les statistiques";
      })
      .addCase(logout.fulfilled, () => freshState())
      .addCase(logout.rejected, () => freshState());
  },
});

export default analyticsReducer.reducer;
