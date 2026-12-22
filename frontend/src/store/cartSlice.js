import { createSlice } from "@reduxjs/toolkit";
import api from "../api/api";
import { isSessionExpired, sessionThunk } from "./sessionThunk";
import { logout } from "./authSlice";

// Panier du client connecté. Chaque réponse du serveur contient le panier
// COMPLET recalculé (prix, stock, totaux) : le navigateur ne calcule rien.
//
// seq : numéro d'ordre des requêtes. Une réponse plus ancienne que celle déjà
// appliquée est ignorée (ex. un chargement lent qui arriverait après un ajout).
let seq = 0;
const withSeq = (request) => async (arg) => {
  const order = ++seq;
  const data = await request(arg);
  return { ...data, seq: order };
};

export const get_cart = sessionThunk(
  "cart/get_cart",
  withSeq(async () => (await api.get("/customer/cart")).data)
);
export const add_to_cart = sessionThunk(
  "cart/add_to_cart",
  withSeq(async ({ productId, quantity = 1 }) => (await api.post("/customer/cart", { productId, quantity })).data)
);
export const update_cart_item = sessionThunk(
  "cart/update_cart_item",
  withSeq(async ({ productId, quantity }) => (await api.put(`/customer/cart/${productId}`, { quantity })).data)
);
export const remove_cart_item = sessionThunk(
  "cart/remove_cart_item",
  withSeq(async (productId) => (await api.delete(`/customer/cart/${productId}`)).data)
);

const productIdOf = (arg) => (typeof arg === "string" ? arg : arg.productId);

const initialState = {
  cart: null,
  status: "idle", // chargement complet du panier (page Panier)
  error: "",
  pending: {}, // { [productId]: true } : modification en cours sur ce produit
  seq: 0,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    const mutations = [add_to_cart, update_cart_item, remove_cart_item];
    builder
      .addCase(get_cart.pending, (state) => {
        state.status = "loading";
        state.error = "";
      })
      .addCase(get_cart.rejected, (state, { payload }) => {
        state.status = "failed";
        state.error = payload?.error || "Impossible de charger le panier";
      })
      .addCase(logout.fulfilled, () => initialState);
    for (const thunk of mutations) {
      builder
        .addCase(thunk.pending, (state, { meta }) => {
          state.pending[productIdOf(meta.arg)] = true;
        })
        .addCase(thunk.rejected, (state, { meta }) => {
          delete state.pending[productIdOf(meta.arg)];
        });
    }
    builder
      // Toute réponse réussie (chargement ou modification) remplace le panier.
      .addMatcher(
        (action) => [get_cart, ...mutations].some((thunk) => thunk.fulfilled.match(action)),
        (state, { payload, meta }) => {
          if (meta.arg !== undefined) delete state.pending[productIdOf(meta.arg)];
          state.status = "succeeded";
          if (payload.seq < state.seq) return;
          state.seq = payload.seq;
          state.cart = payload.cart;
        }
      )
      .addMatcher(isSessionExpired, () => initialState);
  },
});

export default cartSlice.reducer;
