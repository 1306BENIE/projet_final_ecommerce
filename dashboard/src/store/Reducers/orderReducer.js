import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// Commandes : partie de sa boutique pour le vendeur, toutes (lecture seule)
// pour l'admin. Le paiement est confirmé par le serveur avec Stripe : le
// dashboard ne fait qu'afficher, et faire avancer la préparation.

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
  status: error.response?.status ?? 0,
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

// VENDEUR
export const get_seller_orders = request("order/get_seller_orders", ({ status, page, parPage }) =>
  api.get("/seller/orders", { params: { status: status || undefined, page, parPage } })
);
export const get_seller_order = request("order/get_seller_order", (id) => api.get(`/seller/orders/${id}`));
// { id, status: "processing" | "shipped" | "delivered" }
export const update_order_status = request("order/update_order_status", ({ id, status }) =>
  api.put(`/seller/orders/${id}/status`, { status })
);

// ADMIN
export const get_admin_orders = request("order/get_admin_orders", ({ status, page, parPage }) =>
  api.get("/admin/orders", { params: { status: status || undefined, page, parPage } })
);
export const get_admin_order = request("order/get_admin_order", (id) => api.get(`/admin/orders/${id}`));

export const orderReducer = createSlice({
  name: "order",
  initialState: {
    orders: [],
    totalOrder: 0,
    listLoading: false,
    listError: "",
    listRequestId: null, // une réponse de liste arrivée en retard est ignorée
    order: null,
    orderLoading: false,
    orderError: "",
    orderErrorStatus: 0,
    statusSaving: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    for (const thunk of [get_seller_orders, get_admin_orders]) {
      builder
        .addCase(thunk.pending, (state, { meta }) => {
          state.listLoading = true;
          state.listError = "";
          state.listRequestId = meta.requestId;
        })
        .addCase(thunk.fulfilled, (state, { payload, meta }) => {
          if (meta.requestId !== state.listRequestId) return;
          state.listLoading = false;
          state.orders = payload.orders;
          state.totalOrder = payload.totalOrder;
        })
        .addCase(thunk.rejected, (state, { payload, meta }) => {
          if (meta.requestId !== state.listRequestId) return;
          state.listLoading = false;
          state.listError = payload?.error || "Impossible de charger les commandes";
        });
    }
    for (const thunk of [get_seller_order, get_admin_order]) {
      builder
        .addCase(thunk.pending, (state, { meta }) => {
          if (state.order?._id !== meta.arg) state.order = null;
          state.orderLoading = true;
          state.orderError = "";
        })
        .addCase(thunk.fulfilled, (state, { payload }) => {
          state.orderLoading = false;
          state.order = payload.order;
        })
        .addCase(thunk.rejected, (state, { payload }) => {
          state.orderLoading = false;
          state.orderError = payload?.error || "Impossible de charger la commande";
          state.orderErrorStatus = payload?.status ?? 0;
        });
    }
    builder
      .addCase(update_order_status.pending, (state) => {
        state.statusSaving = true;
      })
      .addCase(update_order_status.fulfilled, (state, { payload }) => {
        state.statusSaving = false;
        state.order = payload.order;
      })
      .addCase(update_order_status.rejected, (state) => {
        state.statusSaving = false;
      });
  },
});

export default orderReducer.reducer;
