import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api/api";
import { isSessionExpired, sessionThunk } from "./sessionThunk";
import { logout } from "./authSlice";

// Avis de la fiche produit. La liste est publique ; écrire, modifier ou
// supprimer son avis demande d'être connecté ET d'avoir payé le produit
// (le serveur le vérifie : canReview n'est qu'une indication pour l'écran).

export const REVIEWS_PER_PAGE = 5;

export const get_reviews = createAsyncThunk("review/get_reviews", async ({ productId, page = 1 }, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/home/products/${productId}/reviews`, {
      params: { page, parPage: REVIEWS_PER_PAGE },
    });
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

// { review | null, canReview }
export const get_my_review = sessionThunk(
  "review/get_my_review",
  async (productId) => (await api.get(`/customer/reviews/${productId}`)).data
);

export const save_review = sessionThunk(
  "review/save_review",
  async ({ productId, rating, comment }) => (await api.put(`/customer/reviews/${productId}`, { rating, comment })).data
);

export const delete_review = sessionThunk(
  "review/delete_review",
  async (productId) => (await api.delete(`/customer/reviews/${productId}`)).data
);

// Toujours des objets NEUFS : un objet déjà placé dans l'état est gelé par
// Immer, le réutiliser puis le modifier ferait échouer le reducer.
const emptySummary = () => ({ average: 0, count: 0, distribution: [5, 4, 3, 2, 1].map((rating) => ({ rating, count: 0 })) });
const emptyMine = () => ({ review: null, canReview: false, status: "idle" });
const freshState = (productId = null) => ({
  productId, // produit affiché : les réponses d'un autre produit sont ignorées
  list: { reviews: [], total: 0, page: 1, summary: emptySummary(), status: "idle", error: "", requestId: null },
  mine: emptyMine(),
  saving: false,
  deleting: false,
});

const forOtherProduct = (state, productId) => productId !== state.productId;

const reviewSlice = createSlice({
  name: "review",
  initialState: freshState(),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_reviews.pending, (state, { meta }) => {
        const { productId, page = 1 } = meta.arg;
        if (forOtherProduct(state, productId)) {
          // Nouveau produit : rien de l'ancien ne reste affiché.
          Object.assign(state, freshState(productId));
        }
        state.list.page = page;
        state.list.status = "loading";
        state.list.error = "";
        state.list.requestId = meta.requestId;
      })
      .addCase(get_reviews.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.list.requestId) return;
        state.list.reviews = payload.reviews;
        state.list.total = payload.totalReview;
        state.list.summary = payload.summary;
        state.list.status = "succeeded";
      })
      .addCase(get_reviews.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.list.requestId) return;
        state.list.status = "failed";
        state.list.error = payload?.error || "Impossible de charger les avis";
      })

      .addCase(get_my_review.pending, (state, { meta }) => {
        if (forOtherProduct(state, meta.arg)) return;
        state.mine.status = "loading";
      })
      .addCase(get_my_review.fulfilled, (state, { payload, meta }) => {
        if (forOtherProduct(state, meta.arg)) return;
        state.mine = { review: payload.review, canReview: payload.canReview, status: "succeeded" };
      })
      .addCase(get_my_review.rejected, (state, { meta }) => {
        if (forOtherProduct(state, meta.arg)) return;
        state.mine.status = "failed";
      })

      .addCase(save_review.pending, (state) => {
        state.saving = true;
      })
      .addCase(save_review.fulfilled, (state, { payload, meta }) => {
        state.saving = false;
        if (forOtherProduct(state, meta.arg.productId)) return;
        state.mine.review = payload.review;
        state.list.summary = payload.summary;
      })
      .addCase(save_review.rejected, (state) => {
        state.saving = false;
      })

      .addCase(delete_review.pending, (state) => {
        state.deleting = true;
      })
      .addCase(delete_review.fulfilled, (state, { payload, meta }) => {
        state.deleting = false;
        if (forOtherProduct(state, meta.arg)) return;
        state.mine.review = null;
        if (payload.summary) state.list.summary = payload.summary;
      })
      .addCase(delete_review.rejected, (state) => {
        state.deleting = false;
      })

      // Déconnexion ou session expirée : l'avis et le droit de noter appartenaient au compte précédent.
      .addCase(logout.fulfilled, (state) => {
        state.mine = emptyMine();
      })
      .addMatcher(isSessionExpired, (state) => {
        state.mine = emptyMine();
      });
  },
});

export default reviewSlice.reducer;
