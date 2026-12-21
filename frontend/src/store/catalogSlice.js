import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api/api";

// Catalogue filtré et paginé (page /shop).

export const query_products = createAsyncThunk("catalog/query_products", async (params, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/home/products", { params });
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

const catalogSlice = createSlice({
  name: "catalog",
  initialState: {
    products: [],
    total: 0,
    priceRange: { min: 0, max: 0 },
    category: null, // { name, slug } de la catégorie filtrée
    status: "idle",
    error: "",
    requestId: null, // seule la DERNIÈRE requête lancée met l'écran à jour
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(query_products.pending, (state, { meta }) => {
        state.status = "loading";
        state.error = "";
        state.requestId = meta.requestId;
      })
      .addCase(query_products.fulfilled, (state, { payload, meta }) => {
        // Filtres changés rapidement : une réponse arrivée en retard est ignorée.
        if (meta.requestId !== state.requestId) return;
        state.status = "succeeded";
        state.products = payload.products;
        state.total = payload.total;
        state.priceRange = payload.priceRange;
        state.category = payload.category;
      })
      .addCase(query_products.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return;
        state.status = "failed";
        state.error = payload?.error || "Impossible de charger les produits";
      });
  },
});

export default catalogSlice.reducer;
