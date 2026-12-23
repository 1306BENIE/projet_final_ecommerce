// Serveur temps réel : même adresse que l'API, sans le chemin /api.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SOCKET_URL = new URL(API_URL, window.location.origin).origin;

// Le cookie de session (httpOnly) authentifie le socket ; app: "shop" indique
// au serveur de lire le cookie client, pas celui du dashboard.
// Rien n'est envoyé par le socket : il ne fait que recevoir.
// socket.io-client n'est téléchargé qu'une fois le client connecté : un
// visiteur anonyme ne le charge jamais.
export const createSocket = async () => {
  const { io } = await import("socket.io-client");
  return io(SOCKET_URL, { withCredentials: true, auth: { app: "shop" }, autoConnect: false });
};
