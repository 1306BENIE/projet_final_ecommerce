import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api/api";

// Catégories (en-tête, accueil, filtres), bannières et blocs de la page d'accueil.

export const get_categories = createAsyncThunk(
  "home/get_categories",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/home/categories");
      return data.categories;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  },
  {
    // Chargées une seule fois pour tout le site ; relancées seulement après un échec.
    condition: (_, { getState }) => !["loading", "succeeded"].includes(getState().home.categoriesStatus),
  }
);

export const get_sections = createAsyncThunk("home/get_sections", async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/home/sections");
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

// Carrousel de l'accueil : bannières approuvées par l'admin. Un échec n'est
// pas affiché : l'accueil montre alors son bandeau par défaut.
export const get_banners = createAsyncThunk("home/get_banners", async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/home/banners");
    return data.banners;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

const homeSlice = createSlice({
  name: "home",
  initialState: {
    categories: [],
    categoriesStatus: "idle", // idle | loading | succeeded | failed
    categoriesError: "",
    sections: { featured: [], latest: [], topRated: [], discounted: [] },
    sectionsStatus: "idle",
    sectionsError: "",
    banners: [],
    bannersStatus: "idle", // idle | loading | succeeded | failed
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_categories.pending, (state) => {
        state.categoriesStatus = "loading";
        state.categoriesError = "";
      })
      .addCase(get_categories.fulfilled, (state, { payload }) => {
        state.categoriesStatus = "succeeded";
        state.categories = payload;
      })
      .addCase(get_categories.rejected, (state, { payload }) => {
        state.categoriesStatus = "failed";
        state.categoriesError = payload?.error || "Impossible de charger les catégories";
      })

      .addCase(get_sections.pending, (state) => {
        state.sectionsStatus = "loading";
        state.sectionsError = "";
      })
      .addCase(get_sections.fulfilled, (state, { payload }) => {
        state.sectionsStatus = "succeeded";
        state.sections = payload;
      })
      .addCase(get_sections.rejected, (state, { payload }) => {
        state.sectionsStatus = "failed";
        state.sectionsError = payload?.error || "Impossible de charger les produits";
      })

      .addCase(get_banners.pending, (state) => {
        state.bannersStatus = "loading";
      })
      .addCase(get_banners.fulfilled, (state, { payload }) => {
        state.bannersStatus = "succeeded";
        state.banners = payload;
      })
      .addCase(get_banners.rejected, (state) => {
        state.bannersStatus = "failed";
        state.banners = [];
      });
  },
});

export default homeSlice.reducer;
