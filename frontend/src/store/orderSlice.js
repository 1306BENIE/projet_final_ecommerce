import { createSlice } from "@reduxjs/toolkit";
import api from "../api/api";
import { isSessionExpired, sessionThunk } from "./sessionThunk";
import { logout } from "./authSlice";

// Commandes du client connecté. Tous les montants viennent du serveur ; le
// paiement lui-même se fait sur la page Stripe (checkoutUrl), jamais ici.

// Page « Commander » : panier, montants, dernière adresse, commande en attente.
export const get_checkout = sessionThunk("order/get_checkout", async () => (await api.get("/customer/checkout")).data);

// Crée la commande et renvoie { order, checkoutUrl } : il reste à rediriger vers Stripe.
export const place_order = sessionThunk(
  "order/place_order",
  async (shippingAddress) => (await api.post("/customer/orders", { shippingAddress })).data
);

export const PER_PAGE = 10;
export const get_orders = sessionThunk(
  "order/get_orders",
  async (page = 1) => (await api.get("/customer/orders", { params: { page, parPage: PER_PAGE } })).data
);

// Le serveur revérifie auprès de Stripe une commande en attente de paiement.
export const get_order = sessionThunk("order/get_order", async (id) => (await api.get(`/customer/orders/${id}`)).data);

export const cancel_order = sessionThunk(
  "order/cancel_order",
  async (id) => (await api.post(`/customer/orders/${id}/cancel`)).data
);

const initialState = {
  checkout: { data: null, status: "idle", error: "" },
  list: { orders: [], total: 0, page: 1, status: "idle", error: "" },
  current: { id: null, order: null, status: "idle", error: "", errorStatus: 0 },
  cancelling: false,
};

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_checkout.pending, (state) => {
        state.checkout.status = "loading";
        state.checkout.error = "";
      })
      .addCase(get_checkout.fulfilled, (state, { payload }) => {
        state.checkout = { data: payload, status: "succeeded", error: "" };
      })
      .addCase(get_checkout.rejected, (state, { payload }) => {
        state.checkout.status = "failed";
        state.checkout.error = payload?.error || "Impossible de préparer votre commande";
      })

      .addCase(get_orders.pending, (state, { meta }) => {
        state.list.status = "loading";
        state.list.error = "";
        state.list.page = meta.arg ?? 1;
      })
      .addCase(get_orders.fulfilled, (state, { payload, meta }) => {
        if ((meta.arg ?? 1) !== state.list.page) return; // réponse d'une page déjà quittée
        state.list.orders = payload.orders;
        state.list.total = payload.totalOrder;
        state.list.status = "succeeded";
      })
      .addCase(get_orders.rejected, (state, { payload }) => {
        state.list.status = "failed";
        state.list.error = payload?.error || "Impossible de charger vos commandes";
      })

      .addCase(get_order.pending, (state, { meta }) => {
        // Une autre commande que celle affichée : on n'affiche pas l'ancienne entre-temps.
        if (state.current.id !== meta.arg) state.current.order = null;
        state.current.id = meta.arg;
        state.current.status = "loading";
        state.current.error = "";
      })
      .addCase(get_order.fulfilled, (state, { payload, meta }) => {
        if (state.current.id !== meta.arg) return;
        state.current.order = payload.order;
        state.current.status = "succeeded";
      })
      .addCase(get_order.rejected, (state, { payload, meta }) => {
        if (state.current.id !== meta.arg) return;
        state.current.status = "failed";
        state.current.error = payload?.error || "Impossible de charger cette commande";
        state.current.errorStatus = payload?.status ?? 0;
      })

      .addCase(cancel_order.pending, (state) => {
        state.cancelling = true;
      })
      .addCase(cancel_order.fulfilled, (state, { payload }) => {
        state.cancelling = false;
        if (state.current.id === payload.order._id) state.current.order = payload.order;
        if (state.checkout.data?.pendingOrder?._id === payload.order._id) state.checkout.data.pendingOrder = null;
      })
      .addCase(cancel_order.rejected, (state) => {
        state.cancelling = false;
      })

      .addCase(logout.fulfilled, () => initialState)
      .addMatcher(isSessionExpired, () => initialState);
  },
});

export default orderSlice.reducer;
