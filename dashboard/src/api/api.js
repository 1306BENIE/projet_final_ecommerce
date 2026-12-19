import axios from "axios";

// URL de l'API configurable : REACT_APP_API_URL dans dashboard/.env
// withCredentials : le cookie de session httpOnly est envoyé à chaque requête.
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

export default api;
