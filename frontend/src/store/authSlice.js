import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { errorPayload } from "../api/api";
import { isSessionExpired, sessionThunk } from "./sessionThunk";

// Session du client. Le jeton est dans un cookie httpOnly (customerToken) :
// le navigateur l'envoie tout seul, JavaScript ne le voit jamais. On demande
// donc au serveur qui est connecté (get_me) au démarrage.

const call = (request) => async (arg, { rejectWithValue }) => {
  try {
    return await request(arg);
  } catch (error) {
    return rejectWithValue(errorPayload(error));
  }
};

export const get_me = createAsyncThunk(
  "auth/get_me",
  call(async () => (await api.get("/customer/me")).data.userInfo)
);
export const login = createAsyncThunk(
  "auth/login",
  call(async (credentials) => (await api.post("/customer/login", credentials)).data)
);
export const register = createAsyncThunk(
  "auth/register",
  call(async (fields) => (await api.post("/customer/register", fields)).data)
);
export const logout = createAsyncThunk(
  "auth/logout",
  call(async () => (await api.post("/customer/logout")).data)
);
export const change_password = sessionThunk(
  "auth/change_password",
  async (fields) => (await api.put("/customer/password", fields)).data
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    userInfo: null,
    // Vérification de la session au démarrage : idle → loading → succeeded | failed
    // (failed = serveur injoignable : on ne sait pas si le client est connecté).
    status: "idle",
    // true quand le serveur a refusé la session en cours de route (jeton
    // expiré, mot de passe changé ailleurs) : la page de connexion l'explique.
    sessionExpired: false,
    // true après une déconnexion volontaire : les pages protégées renvoient
    // alors vers l'accueil, et non vers la connexion.
    loggedOut: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(get_me.pending, (state) => {
        state.status = "loading";
      })
      .addCase(get_me.fulfilled, (state, { payload }) => {
        state.status = "succeeded";
        state.userInfo = payload;
      })
      .addCase(get_me.rejected, (state, { payload }) => {
        state.userInfo = null;
        // 401 : simplement pas connecté. Autre erreur : vérification impossible.
        state.status = payload?.status === 401 ? "succeeded" : "failed";
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.status = "succeeded";
        state.userInfo = payload.userInfo;
        state.sessionExpired = false;
        state.loggedOut = false;
      })
      .addCase(register.fulfilled, (state, { payload }) => {
        state.status = "succeeded";
        state.userInfo = payload.userInfo;
        state.sessionExpired = false;
        state.loggedOut = false;
      })
      .addCase(logout.fulfilled, (state) => {
        state.userInfo = null;
        state.loggedOut = true;
      })
      .addMatcher(isSessionExpired, (state) => {
        state.sessionExpired = Boolean(state.userInfo);
        state.userInfo = null;
      });
  },
});

export default authSlice.reducer;
