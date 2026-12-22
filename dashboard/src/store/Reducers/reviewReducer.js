import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// Modération des avis clients (admin). La note moyenne des produits est
// recalculée par le serveur après chaque suppression.

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
  status: error.response?.status ?? 0,
});

export const get_admin_reviews = createAsyncThunk(
  "review/get_admin_reviews",
  async ({ rating, page, parPage }, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/admin/reviews", { params: { rating: rating || undefined, page, parPage } });
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  }
);

export const delete_review = createAsyncThunk("review/delete_review", async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.delete(`/admin/reviews/${id}`);
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

export const reviewReducer = createSlice({
  name: "review",
  initialState: {
    reviews: [],
    totalReview: 0,
    loading: false,
    error: "",
    requestId: null, // une réponse arrivée en retard est ignorée
    deleting: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_admin_reviews.pending, (state, { meta }) => {
        state.loading = true;
        state.error = "";
        state.requestId = meta.requestId;
      })
      .addCase(get_admin_reviews.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return;
        state.loading = false;
        state.reviews = payload.reviews;
        state.totalReview = payload.totalReview;
      })
      .addCase(get_admin_reviews.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return;
        state.loading = false;
        state.error = payload?.error || "Impossible de charger les avis";
      })
      .addCase(delete_review.pending, (state) => {
        state.deleting = true;
      })
      .addCase(delete_review.fulfilled, (state, { meta }) => {
        state.deleting = false;
        state.reviews = state.reviews.filter((review) => review._id !== meta.arg);
        state.totalReview = Math.max(0, state.totalReview - 1);
      })
      .addCase(delete_review.rejected, (state) => {
        state.deleting = false;
      });
  },
});

export default reviewReducer.reducer;
