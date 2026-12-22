import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";

// La session vit dans un cookie httpOnly posé par le backend : le jeton n'est
// jamais accessible au JavaScript (ni localStorage, ni state). L'identité et le
// rôle viennent de la réponse du serveur (/get-user ou login).

// Anciennes clés stockées par les versions précédentes : on les purge.
localStorage.removeItem("accessToken");
localStorage.removeItem("userInfo");

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
});

const authThunk = (type, request) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      const { data } = await request(arg);
      return data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  });

export const admin_login = authThunk("auth/admin_login", (info) => api.post("/admin-login", info));
export const seller_login = authThunk("auth/seller_login", (info) => api.post("/seller-login", info));
export const seller_register = authThunk("auth/seller_register", (info) => api.post("/seller-register", info));
export const get_user_info = authThunk("auth/get_user_info", () => api.get("/get-user"));
export const logout = authThunk("auth/logout", () => api.post("/logout"));

// Profil de l'utilisateur connecté : chaque réponse renvoie userInfo à jour.
export const upload_profile_image = authThunk("auth/upload_profile_image", (file) => {
  const formData = new FormData();
  formData.append("image", file);
  return api.put("/seller/profile-image", formData);
});
export const update_shop_info = authThunk("auth/update_shop_info", (shopInfo) => api.put("/seller/shop-info", shopInfo));
export const change_password = authThunk("auth/change_password", (passwords) => api.put("/change-password", passwords));

const initialState = {
  successMessage: "",
  errorMessage: "",
  loader: false,
  userInfo: null,
  role: "",
  // false tant que la première vérification de session (/get-user) n'a pas répondu :
  // les routes protégées attendent au lieu de rediriger trop tôt vers /login.
  authChecked: false,
  // Action de profil en cours : "image" | "shop" | "password" | null
  profileBusy: null,
};

const setUser = (state, userInfo) => {
  state.userInfo = userInfo;
  state.role = userInfo?.role || "";
  state.authChecked = true;
};

export const authReducer = createSlice({
  name: "auth",
  initialState,
  reducers: {
    messageClear: (state) => {
      state.errorMessage = "";
      state.successMessage = "";
    },
  },
  extraReducers: (builder) => {
    // Connexion et inscription : même traitement pour les trois.
    for (const thunk of [admin_login, seller_login, seller_register]) {
      builder.addCase(thunk.pending, (state) => {
        state.loader = true;
      });
      builder.addCase(thunk.rejected, (state, { payload }) => {
        state.loader = false;
        state.errorMessage = payload.error;
      });
      builder.addCase(thunk.fulfilled, (state, { payload }) => {
        state.loader = false;
        state.successMessage = payload.message;
        setUser(state, payload.userInfo);
      });
    }

    builder.addCase(get_user_info.fulfilled, (state, { payload }) => {
      setUser(state, payload.userInfo);
    });
    // Pas de session valide (401) ou serveur injoignable : utilisateur déconnecté.
    builder.addCase(get_user_info.rejected, (state) => {
      setUser(state, null);
    });

    const profileActions = [
      [upload_profile_image, "image"],
      [update_shop_info, "shop"],
      [change_password, "password"],
    ];
    for (const [thunk, busy] of profileActions) {
      builder.addCase(thunk.pending, (state) => {
        state.profileBusy = busy;
      });
      builder.addCase(thunk.rejected, (state) => {
        state.profileBusy = null;
      });
      builder.addCase(thunk.fulfilled, (state, { payload }) => {
        state.profileBusy = null;
        if (payload.userInfo) setUser(state, payload.userInfo);
      });
    }

    // Déconnexion : on vide l'état même si l'appel échoue (le cookie expirera).
    const resetSession = () => ({ ...initialState, authChecked: true });
    builder.addCase(logout.fulfilled, resetSession);
    builder.addCase(logout.rejected, resetSession);

    // Compte de versement relu chez Stripe (page Paiements) : le profil affiche
    // aussitôt le nouvel état. Action désignée par son type pour éviter un
    // import circulaire avec payoutReducer.
    builder.addMatcher(
      (action) => action.type === "payout/refresh_stripe_account/fulfilled",
      (state, { payload }) => {
        if (state.userInfo?.role === "seller") {
          state.userInfo.payment = payload.stripe.ready ? "active" : "inactive";
        }
      }
    );
  },
});

export const { messageClear } = authReducer.actions;
export default authReducer.reducer;
