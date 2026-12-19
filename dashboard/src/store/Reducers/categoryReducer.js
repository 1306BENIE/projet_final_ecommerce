import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// AJOUT D'UNE CATÉGORIE
export const categoryAdd = createAsyncThunk(
  "category/categoryAdd",
  async ({ name, image }, { rejectWithValue, fulfillWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("image", image);
      const { data } = await api.post("/category-add", formData, {
        withCredentials: true,
      });
      // console.log(data);
      return fulfillWithValue(data);
    } catch (error) {
      // console.log(error.response.data);
      return rejectWithValue(error.response?.data);
    }
  }
);

// LISTE DES CATÉGORIES (pagination + recherche)
export const get_category = createAsyncThunk(
  "category/get_category",
  async (
    { parPage, page, searchValue },
    { rejectWithValue, fulfillWithValue }
  ) => {
    try {
      const { data } = await api.get("/category-get", {
        params: { page, parPage, searchValue },
        withCredentials: true,
      });
      return fulfillWithValue(data);
    } catch (error) {
      return rejectWithValue(error.response?.data);
    }
  }
);

export const categoryReducer = createSlice({
  name: "category",
  initialState: {
    successMessage: "",
    errorMessage: "",
    loader: false,
    categorys: [],
    totalCategory: 0,
  },
  reducers: {
    messageClear: (state, _) => {
      state.errorMessage = "";
      state.successMessage = "";
    },
  },
  extraReducers: (builder) => {
    builder.addCase(get_category.fulfilled, (state, { payload }) => {
      state.categorys = payload.categorys;
      state.totalCategory = payload.totalCategory;
    });
    builder.addCase(get_category.rejected, (state, { payload }) => {
      state.errorMessage = payload?.error || "Impossible de charger les catégories";
    });
    builder.addCase(categoryAdd.pending, (state, { payload }) => {
      state.loader = true;
    });
    builder.addCase(categoryAdd.rejected, (state, { payload }) => {
      state.loader = false;
      state.errorMessage = payload?.error;
    });
    // La liste est rechargée par la page après l'ajout (pagination et tri côté serveur).
    builder.addCase(categoryAdd.fulfilled, (state, { payload }) => {
      state.loader = false;
      state.successMessage = payload.message;
    });
  },
});
export const { messageClear } = categoryReducer.actions;
export default categoryReducer.reducer;
