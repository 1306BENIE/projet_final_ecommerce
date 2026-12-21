import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api/api";

// Fiche produit (page /product/:slug) et suggestions.

export const get_product = createAsyncThunk("product/get_product", async (slug, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/home/product/${encodeURIComponent(slug)}`);
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

const productSlice = createSlice({
  name: "product",
  initialState: {
    slug: "", // produit demandé : l'écran n'affiche jamais la fiche d'un autre produit
    product: null,
    related: [],
    moreFromShop: [],
    status: "idle",
    error: "",
    notFound: false,
    requestId: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_product.pending, (state, { meta }) => {
        state.slug = meta.arg;
        state.status = "loading";
        state.error = "";
        state.notFound = false;
        state.requestId = meta.requestId;
      })
      .addCase(get_product.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return;
        state.status = "succeeded";
        state.product = payload.product;
        state.related = payload.related;
        state.moreFromShop = payload.moreFromShop;
      })
      .addCase(get_product.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return;
        state.status = "failed";
        state.notFound = payload?.status === 404;
        state.error = payload?.error || "Impossible de charger le produit";
      });
  },
});

export default productSlice.reducer;
