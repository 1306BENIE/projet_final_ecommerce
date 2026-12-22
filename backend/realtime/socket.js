const { Server } = require("socket.io");
const adminModel = require("../models/adminModel");
const sellerModel = require("../models/sellerModel");
const conversationModel = require("../models/conversationModel");
const { STAFF_COOKIE, CUSTOMER_COOKIE } = require("../utiles/authCookie");
const { customerFromToken, staffFromToken } = require("../utiles/session");
const { allowedOrigins } = require("../utiles/origins");

// Temps réel (socket.io) : le serveur POUSSE les nouveaux messages et la
// présence. Les clients n'envoient rien par le socket : un message passe
// toujours par l'API (session, validation, enregistrement), puis est diffusé.

let io = null;

// Présence : nombre de sockets ouverts par personne. Clés "customer:<id>",
// "seller:<id>", et "admin" pour le support (en ligne si un admin est connecté).
const online = new Map();

const presenceKey = ({ role, id }) => (role === "admin" ? "admin" : `${role}:${id}`);
// Salon personnel : tous les onglets d'une même personne ; "admins" pour toute l'équipe.
const userRoom = (role, id) => (role === "admin" ? "admins" : `${role}:${id}`);
// Salon de ceux qui suivent la présence d'une personne.
const watchRoom = (key) => `watch:${key}`;

const isOnline = (key) => online.has(key);

const parseCookies = (header = "") => {
  const cookies = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 1) continue;
    const value = part.slice(index + 1).trim();
    try {
      cookies[part.slice(0, index).trim()] = decodeURIComponent(value);
    } catch {
      cookies[part.slice(0, index).trim()] = value;
    }
  }
  return cookies;
};

// L'application qui se connecte indique quel cookie lire : un même navigateur
// peut être connecté à la boutique (client) et au dashboard (vendeur) à la fois.
const authenticate = async ({ headers, auth }) => {
  const cookies = parseCookies(headers.cookie);
  if (auth?.app === "shop") {
    const customer = await customerFromToken(cookies[CUSTOMER_COOKIE]);
    return customer && { role: "customer", id: String(customer._id) };
  }
  if (auth?.app === "dashboard") {
    const staff = staffFromToken(cookies[STAFF_COOKIE]);
    if (!staff) return null;
    const Model = staff.role === "admin" ? adminModel : sellerModel;
    return (await Model.exists({ _id: staff.id })) ? staff : null;
  }
  return null;
};

// Personnes dont cet utilisateur voit la présence : ses interlocuteurs.
// Les admins voient tous les vendeurs (diffusé dans le salon "admins").
const partnerKeys = async ({ role, id }) => {
  if (role === "customer") {
    const sellerIds = await conversationModel.distinct("sellerId", { kind: "customer_seller", customerId: id });
    return sellerIds.map((sellerId) => `seller:${sellerId}`);
  }
  if (role === "seller") {
    const customerIds = await conversationModel.distinct("customerId", { kind: "customer_seller", sellerId: id });
    return ["admin", ...customerIds.map((customerId) => `customer:${customerId}`)];
  }
  return [];
};

// N'émet qu'aux passages hors ligne ↔ en ligne (premier onglet ouvert, dernier fermé).
const updatePresence = (user, delta) => {
  const key = presenceKey(user);
  const before = online.get(key) || 0;
  const after = before + delta;
  if (after > 0) online.set(key, after);
  else online.delete(key);
  if ((before > 0) === (after > 0)) return;
  const payload = { key, online: after > 0 };
  io.to(watchRoom(key)).emit("chat:presence", payload);
  if (user.role === "seller") io.to("admins").emit("chat:presence", payload);
};

const onConnection = async (socket) => {
  const { user } = socket.data;
  socket.join(userRoom(user.role, user.id));
  updatePresence(user, 1);
  socket.on("disconnect", () => updatePresence(user, -1));
  try {
    const keys = await partnerKeys(user);
    if (keys.length) socket.join(keys.map(watchRoom));
  } catch (error) {
    console.error("Présence indisponible :", error.message);
  }
};

const initSocket = (httpServer) => {
  const origins = allowedOrigins();
  io = new Server(httpServer, {
    cors: { origin: origins, credentials: true },
    // Une page d'un autre site ne peut pas ouvrir de socket avec le cookie du visiteur.
    allowRequest: (req, callback) => callback(null, origins.includes(req.headers.origin)),
    // Les clients n'envoient rien de volumineux : les messages passent par l'API.
    maxHttpBufferSize: 10_000,
    serveClient: false,
  });
  io.use(async (socket, next) => {
    try {
      const user = await authenticate(socket.handshake);
      if (!user) return next(new Error("unauthorized"));
      socket.data.user = user;
      return next();
    } catch (error) {
      console.error("Authentification du socket impossible :", error.message);
      return next(new Error("unauthorized"));
    }
  });
  io.on("connection", onConnection);
  return io;
};

// Ferme le serveur temps réel (et le serveur HTTP qui le porte). Pour les tests.
const closeSocket = () =>
  new Promise((resolve) => {
    if (!io) return resolve();
    const server = io;
    io = null;
    online.clear();
    server.close(() => resolve());
  });

// Sans serveur temps réel (tests HTTP, scripts), les émissions sont ignorées.
const emitToUser = (role, id, event, payload) => {
  io?.to(userRoom(role, id)).emit(event, payload);
};

// Nouvelle conversation client–vendeur : chacun suit désormais la présence de l'autre.
const linkPresence = ({ customerId, sellerId }) => {
  if (!io) return;
  io.in(userRoom("customer", customerId)).socketsJoin(watchRoom(`seller:${sellerId}`));
  io.in(userRoom("seller", sellerId)).socketsJoin(watchRoom(`customer:${customerId}`));
};

module.exports = { initSocket, closeSocket, emitToUser, linkPresence, isOnline };
