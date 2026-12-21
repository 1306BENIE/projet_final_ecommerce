import axios from "axios";

// URL de l'API configurable : VITE_API_URL dans frontend/.env.local
// withCredentials : le cookie de session httpOnly sera envoyé (comptes clients, phase 5).
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 15000,
});

// Erreur d'API → { error, status } : message lisible pour l'écran, code pour
// distinguer « introuvable » (404) d'une panne (0 = serveur injoignable).
export const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
  status: error.response?.status ?? 0,
});

export default api;
