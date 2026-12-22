import { io } from "socket.io-client";

// Serveur temps réel : même adresse que l'API, sans le chemin /api.
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";
const SOCKET_URL = new URL(API_URL).origin;

// Le cookie de session (httpOnly) authentifie le socket ; app: "dashboard"
// indique au serveur de lire le cookie admin/vendeur, pas celui de la boutique.
// Rien n'est envoyé par le socket : il ne fait que recevoir.
export const createSocket = () =>
  io(SOCKET_URL, { withCredentials: true, auth: { app: "dashboard" }, autoConnect: false });
