import { createAsyncThunk } from "@reduxjs/toolkit";
import { errorPayload } from "../api/api";

// Thunk d'une route réservée au client connecté. Un 401 y signifie « session
// expirée » (jeton expiré, mot de passe changé sur un autre appareil...) :
// authSlice déconnecte alors l'utilisateur, et les pages protégées renvoient
// vers la connexion.
export const sessionThunk = (type, request) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      return await request(arg);
    } catch (error) {
      const payload = errorPayload(error);
      return rejectWithValue({ ...payload, sessionExpired: payload.status === 401 });
    }
  });

export const isSessionExpired = (action) => action.type.endsWith("/rejected") && action.payload?.sessionExpired === true;
