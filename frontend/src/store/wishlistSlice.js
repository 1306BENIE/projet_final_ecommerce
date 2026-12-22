import { createSlice } from "@reduxjs/toolkit";
import api from "../api/api";
import { isSessionExpired, sessionThunk } from "./sessionThunk";
import { logout } from "./authSlice";

// Liste de souhaits du client connecté. Même principe que le panier : chaque
// réponse contient la liste complète, et seq écarte les réponses dépassées.
let seq = 0;
const withSeq = (request) => async (arg) => {
  const order = ++seq;
  const data = await request(arg);
  return { ...data, seq: order };
};

export const get_wishlist = sessionThunk(
  "wishlist/get_wishlist",
  withSeq(async () => (await api.get("/customer/wishlist")).data)
);
export const add_to_wishlist = sessionThunk(
  "wishlist/add_to_wishlist",
  withSeq(async (productId) => (await api.put(`/customer/wishlist/${productId}`)).data)
);
export const remove_from_wishlist = sessionThunk(
  "wishlist/remove_from_wishlist",
  withSeq(async (productId) => (await api.delete(`/customer/wishlist/${productId}`)).data)
);

const initialState = {
  items: [],
  productIds: [],
  status: "idle",
  error: "",
  pending: {}, // { [productId]: true }
  seq: 0,
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    const mutations = [add_to_wishlist, remove_from_wishlist];
    builder
      .addCase(get_wishlist.pending, (state) => {
        state.status = "loading";
        state.error = "";
      })
      .addCase(get_wishlist.rejected, (state, { payload }) => {
        state.status = "failed";
        state.error = payload?.error || "Impossible de charger votre liste de souhaits";
      })
      .addCase(logout.fulfilled, () => initialState);
    // Cœur « optimiste » : il change dès le clic (l'aller-retour au serveur peut
    // prendre une seconde) et revient en arrière si le serveur refuse.
    const add = (state, id) => {
      if (!state.productIds.includes(id)) state.productIds.unshift(id);
    };
    const remove = (state, id) => {
      state.productIds = state.productIds.filter((productId) => productId !== id);
    };
    builder
      .addCase(add_to_wishlist.pending, (state, { meta }) => {
        state.pending[meta.arg] = true;
        add(state, meta.arg);
      })
      .addCase(add_to_wishlist.rejected, (state, { meta }) => {
        delete state.pending[meta.arg];
        remove(state, meta.arg);
      })
      .addCase(remove_from_wishlist.pending, (state, { meta }) => {
        state.pending[meta.arg] = true;
        remove(state, meta.arg);
      })
      .addCase(remove_from_wishlist.rejected, (state, { meta }) => {
        delete state.pending[meta.arg];
        add(state, meta.arg);
      });
    builder
      .addMatcher(
        (action) => [get_wishlist, ...mutations].some((thunk) => thunk.fulfilled.match(action)),
        (state, { payload, meta }) => {
          if (meta.arg !== undefined) delete state.pending[meta.arg];
          state.status = "succeeded";
          if (payload.seq < state.seq) return;
          state.seq = payload.seq;
          state.items = payload.wishlist.items;
          state.productIds = payload.wishlist.productIds;
        }
      )
      .addMatcher(isSessionExpired, () => initialState);
  },
});

export default wishlistSlice.reducer;
