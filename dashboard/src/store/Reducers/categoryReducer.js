import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// Chaque action renvoie son résultat à l'écran qui l'a lancée
// (dispatch(action).unwrap()) : pas de message global à nettoyer, donc pas de
// notification fantôme qui réapparaît en changeant de page.

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
});

const toFormData = ({ name, image }) => {
  const formData = new FormData();
  formData.append("name", name);
  if (image) formData.append("image", image);
  return formData;
};

// LISTE (pagination + recherche)
export const get_category = createAsyncThunk(
  "category/get_category",
  async ({ parPage, page, searchValue }, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/category-get", { params: { page, parPage, searchValue } });
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  }
);

// OPTIONS du sélecteur de catégorie (formulaire produit) : recherche côté
// serveur, sans toucher à la liste de la page Catégories.
export const fetchCategoryOptions = createAsyncThunk(
  "category/fetchCategoryOptions",
  async (searchValue, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/category-get", { params: { page: 1, parPage: 20, searchValue } });
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  }
);

// AJOUT (nom + image obligatoire)
export const categoryAdd = createAsyncThunk("category/categoryAdd", async (category, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/category-add", toFormData(category));
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

// MODIFICATION (nom + image facultative)
export const updateCategory = createAsyncThunk(
  "category/updateCategory",
  async ({ id, name, image }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/category-update/${id}`, toFormData({ name, image }));
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  }
);

// SUPPRESSION
export const deleteCategory = createAsyncThunk("category/deleteCategory", async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.delete(`/category/${id}`);
    return data;
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
});

export const categoryReducer = createSlice({
  name: "category",
  initialState: {
    categorys: [],
    totalCategory: 0,
    listLoading: false,
    listError: "",
    // Identifiant de la dernière requête de liste : une réponse plus ancienne
    // arrivée en retard (recherche tapée vite) est ignorée.
    listRequestId: null,
    saving: false,
    deletingId: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_category.pending, (state, { meta }) => {
        state.listLoading = true;
        state.listError = "";
        state.listRequestId = meta.requestId;
      })
      .addCase(get_category.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.listRequestId) return;
        state.listLoading = false;
        state.categorys = payload.categorys;
        state.totalCategory = payload.totalCategory;
      })
      .addCase(get_category.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.listRequestId) return;
        state.listLoading = false;
        state.listError = payload?.error || "Impossible de charger les catégories";
      });

    for (const thunk of [categoryAdd, updateCategory]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
        })
        .addCase(thunk.rejected, (state) => {
          state.saving = false;
        });
    }
    builder
      .addCase(categoryAdd.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateCategory.fulfilled, (state, { payload }) => {
        state.saving = false;
        // Mise à jour immédiate de la ligne modifiée, sans attendre le rechargement.
        const index = state.categorys.findIndex((c) => c._id === payload.category._id);
        if (index !== -1) state.categorys[index] = payload.category;
      });

    builder
      .addCase(deleteCategory.pending, (state, { meta }) => {
        state.deletingId = meta.arg;
      })
      .addCase(deleteCategory.rejected, (state) => {
        state.deletingId = null;
      })
      .addCase(deleteCategory.fulfilled, (state) => {
        state.deletingId = null;
      });
  },
});

export default categoryReducer.reducer;
