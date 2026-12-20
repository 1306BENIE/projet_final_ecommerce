import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// Même principe que categoryReducer : chaque écran consomme le résultat de
// l'action qu'il lance (dispatch(action).unwrap()), sans message global.

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
});

// Enveloppe commune : renvoie data, ou { error } en cas d'échec.
const request = (type, call) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      const { data } = await call(arg);
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  });

const imagesFormData = (fieldName, files) => {
  const formData = new FormData();
  files.forEach((file) => formData.append(fieldName, file));
  return formData;
};

// LISTE (pagination, recherche, filtre « en promotion »)
export const get_products = request("product/get_products", ({ parPage, page, searchValue, discounted }) =>
  api.get("/products-get", {
    params: { page, parPage, searchValue, discounted: discounted ? "true" : undefined },
  })
);

// DÉTAIL (écran de modification)
export const get_product = request("product/get_product", (id) => api.get(`/product-get/${id}`));

// AJOUT : champs + 1 à 6 images en une seule requête multipart
export const add_product = request("product/add_product", ({ fields, images }) => {
  const formData = imagesFormData("images", images);
  Object.entries(fields).forEach(([key, value]) => formData.append(key, value));
  return api.post("/product-add", formData);
});

// MODIFICATION des champs (JSON) ; les images ont leurs propres actions
export const update_product = request("product/update_product", ({ id, fields }) =>
  api.put(`/product-update/${id}`, fields)
);

export const delete_product = request("product/delete_product", (id) => api.delete(`/product/${id}`));

export const add_product_images = request("product/add_product_images", ({ id, files }) =>
  api.post(`/product/${id}/images`, imagesFormData("images", files))
);

export const replace_product_image = request("product/replace_product_image", ({ id, imageId, file }) =>
  api.put(`/product/${id}/images/${imageId}`, imagesFormData("image", [file]))
);

export const delete_product_image = request("product/delete_product_image", ({ id, imageId }) =>
  api.delete(`/product/${id}/images/${imageId}`)
);

const imageActions = [add_product_images, replace_product_image, delete_product_image];

export const productReducer = createSlice({
  name: "product",
  initialState: {
    // Liste
    products: [],
    totalProduct: 0,
    listLoading: false,
    listError: "",
    listRequestId: null, // une réponse de liste arrivée en retard est ignorée
    deletingId: null,
    // Produit en cours de modification
    product: null,
    productLoading: false,
    productError: "",
    // Enregistrements
    saving: false,
    imageBusy: null, // "add" ou identifiant de l'image en cours de traitement
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_products.pending, (state, { meta }) => {
        state.listLoading = true;
        state.listError = "";
        state.listRequestId = meta.requestId;
      })
      .addCase(get_products.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.listRequestId) return;
        state.listLoading = false;
        state.products = payload.products;
        state.totalProduct = payload.totalProduct;
      })
      .addCase(get_products.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.listRequestId) return;
        state.listLoading = false;
        state.listError = payload?.error || "Impossible de charger les produits";
      })

      .addCase(get_product.pending, (state) => {
        state.product = null;
        state.productLoading = true;
        state.productError = "";
      })
      .addCase(get_product.fulfilled, (state, { payload }) => {
        state.productLoading = false;
        state.product = payload.product;
      })
      .addCase(get_product.rejected, (state, { payload }) => {
        state.productLoading = false;
        state.productError = payload?.error || "Impossible de charger le produit";
      })

      .addCase(delete_product.pending, (state, { meta }) => {
        state.deletingId = meta.arg;
      })
      .addCase(delete_product.fulfilled, (state) => {
        state.deletingId = null;
      })
      .addCase(delete_product.rejected, (state) => {
        state.deletingId = null;
      });

    for (const thunk of [add_product, update_product]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.saving = true;
        })
        .addCase(thunk.rejected, (state) => {
          state.saving = false;
        });
    }
    builder
      .addCase(add_product.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(update_product.fulfilled, (state, { payload }) => {
        state.saving = false;
        state.product = payload.product;
      });

    // Les actions sur les images renvoient le produit à jour.
    for (const thunk of imageActions) {
      builder
        .addCase(thunk.pending, (state, { meta }) => {
          state.imageBusy = meta.arg.imageId || "add";
        })
        .addCase(thunk.fulfilled, (state, { payload }) => {
          state.imageBusy = null;
          state.product = payload.product;
        })
        .addCase(thunk.rejected, (state) => {
          state.imageBusy = null;
        });
    }
  },
});

export default productReducer.reducer;
