import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";
import { logout } from "./authReducer";

// Gains et retraits.
// - Vendeur : solde (calculé par le serveur), compte de versement Stripe
//   Connect, demandes de retrait.
// - Admin : demandes à traiter (virement Stripe, paiement manuel, refus).
// Aucun montant n'est calculé ici : le serveur fait foi.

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

// --- Vendeur ---
export const get_seller_payouts = thunk("payout/get_seller_payouts", ({ page, parPage }) =>
  api.get("/seller/payouts", { params: { page, parPage } })
);
export const request_payout = thunk("payout/request_payout", (amount) => api.post("/seller/payouts", { amount }));
export const start_stripe_onboarding = thunk("payout/start_stripe_onboarding", () =>
  api.post("/seller/payouts/stripe/onboarding")
);
export const refresh_stripe_account = thunk("payout/refresh_stripe_account", () =>
  api.post("/seller/payouts/stripe/refresh")
);

// --- Admin ---
export const get_admin_payouts = thunk("payout/get_admin_payouts", ({ status, page, parPage }) =>
  api.get("/admin/payouts", { params: { status: status || undefined, page, parPage } })
);
export const pay_with_stripe = thunk("payout/pay_with_stripe", (id) => api.post(`/admin/payouts/${id}/stripe`));
export const pay_manually = thunk("payout/pay_manually", ({ id, reference }) =>
  api.post(`/admin/payouts/${id}/manual`, { reference })
);
export const reject_payout = thunk("payout/reject_payout", ({ id, reason }) =>
  api.post(`/admin/payouts/${id}/reject`, { reason })
);

const freshState = () => ({
  seller: {
    loaded: false,
    loading: false,
    error: "",
    requestId: null, // une réponse arrivée en retard est ignorée
    currency: "",
    commissionPercent: 0,
    minAmount: 0,
    balance: null,
    stripe: { enabled: false, connected: false, ready: false },
    payouts: [],
    totalPayout: 0,
  },
  admin: {
    loading: false,
    error: "",
    requestId: null,
    payouts: [],
    totalPayout: 0,
    stripeEnabled: false,
  },
  // Action en cours : "request", "onboarding", "refresh", ou l'identifiant
  // de la demande que l'admin est en train de traiter.
  busy: null,
});

const startBusy = (key) => (state) => {
  state.busy = key;
};
const stopBusy = (state) => {
  state.busy = null;
};

export const payoutReducer = createSlice({
  name: "payout",
  initialState: freshState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Vendeur : page Paiements.
      .addCase(get_seller_payouts.pending, (state, { meta }) => {
        state.seller.loading = true;
        state.seller.error = "";
        state.seller.requestId = meta.requestId;
      })
      .addCase(get_seller_payouts.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.seller.requestId) return;
        state.seller = { ...state.seller, ...payload, loaded: true, loading: false };
      })
      .addCase(get_seller_payouts.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.seller.requestId) return;
        state.seller.loading = false;
        state.seller.error = payload?.error || "Impossible de charger vos paiements";
      })
      .addCase(request_payout.pending, startBusy("request"))
      .addCase(request_payout.fulfilled, (state, { payload }) => {
        state.busy = null;
        state.seller.balance = payload.balance;
      })
      .addCase(request_payout.rejected, stopBusy)
      .addCase(start_stripe_onboarding.pending, startBusy("onboarding"))
      // Pas de fin d'attente en cas de succès : la page part vers Stripe.
      .addCase(start_stripe_onboarding.rejected, stopBusy)
      .addCase(refresh_stripe_account.pending, startBusy("refresh"))
      .addCase(refresh_stripe_account.fulfilled, (state, { payload }) => {
        state.busy = null;
        const { enabled, connected, ready } = payload.stripe;
        state.seller.stripe = { enabled, connected, ready };
      })
      .addCase(refresh_stripe_account.rejected, stopBusy)

      // Admin : demandes de retrait.
      .addCase(get_admin_payouts.pending, (state, { meta }) => {
        state.admin.loading = true;
        state.admin.error = "";
        state.admin.requestId = meta.requestId;
      })
      .addCase(get_admin_payouts.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.admin.requestId) return;
        state.admin = { ...state.admin, ...payload, loading: false };
      })
      .addCase(get_admin_payouts.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.admin.requestId) return;
        state.admin.loading = false;
        state.admin.error = payload?.error || "Impossible de charger les demandes";
      });

    for (const action of [pay_with_stripe, pay_manually, reject_payout]) {
      builder
        .addCase(action.pending, (state, { meta }) => {
          state.busy = typeof meta.arg === "string" ? meta.arg : meta.arg.id;
        })
        .addCase(action.fulfilled, stopBusy)
        .addCase(action.rejected, stopBusy);
    }

    // Déconnexion : rien ne reste en mémoire pour le compte suivant.
    builder.addCase(logout.fulfilled, () => freshState()).addCase(logout.rejected, () => freshState());
  },
});

export default payoutReducer.reducer;
