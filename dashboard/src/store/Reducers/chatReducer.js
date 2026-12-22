import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";
import { logout } from "./authReducer";

// Messages du dashboard, trois usages (« scope ») :
// - customers : le vendeur et ses clients (une conversation par client) ;
// - support   : le vendeur et l'équipe admin (une seule conversation) ;
// - sellers   : l'admin et les vendeurs (une conversation par vendeur).
// Les envois passent par l'API ; messages reçus, lectures et présence arrivent
// par le socket (realtime/useChatSocket.js).

export const MESSAGE_MAX = 1000;

const ENDPOINTS = {
  customers: { list: "/seller/chat/conversations", thread: (key) => `/seller/chat/conversations/${key}` },
  support: { thread: () => "/seller/chat/support" },
  sellers: { list: "/admin/chat/conversations", thread: (key) => `/admin/chat/sellers/${key}` },
};

const errorPayload = (error) => ({
  error: error.response?.data?.error || "Impossible de joindre le serveur",
  status: error.response?.status ?? 0,
});

const chatThunk = (type, request) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      return (await request(arg)).data;
    } catch (error) {
      return rejectWithValue(errorPayload(error));
    }
  });

export const get_chat_conversations = chatThunk("chat/get_conversations", (scope) => api.get(ENDPOINTS[scope].list));

// key : identifiant de la conversation (customers), du vendeur (sellers), ou rien (support).
export const get_chat_messages = chatThunk("chat/get_messages", ({ scope, key, before }) =>
  api.get(`${ENDPOINTS[scope].thread(key)}/messages`, { params: { before } })
);

export const send_chat_message = chatThunk("chat/send_message", ({ scope, key, text }) =>
  api.post(`${ENDPOINTS[scope].thread(key)}/messages`, { text })
);

export const mark_chat_read = chatThunk("chat/mark_read", ({ scope, key }) =>
  api.put(`${ENDPOINTS[scope].thread(key)}/read`)
);

// Non-lus et présence du support, pour le menu du vendeur (sans toucher au fil affiché).
export const get_support_status = chatThunk("chat/get_support_status", () =>
  api.get("/seller/chat/support/messages", { params: { limit: 1 } })
);

// Toujours des objets NEUFS : un objet déjà placé dans l'état est gelé par Immer.
const emptyThread = (scope = null, key = null) => ({
  scope,
  key, // fil affiché : les réponses d'un autre fil sont ignorées
  conversationId: null, // inconnu tant que personne n'a écrit (support, admin)
  seller: null, // fiche du vendeur (scope sellers)
  online: false,
  messages: [],
  hasMore: false,
  status: "idle",
  error: "",
  notFound: false,
  loadingOlder: false,
  stale: false, // message reçu qu'on n'a pas pu rattacher : fil à recharger
  requestId: null,
});
const emptyList = (scope = null) => ({ scope, conversations: [], status: "idle", error: "" });
const freshState = () => ({
  list: emptyList(),
  thread: emptyThread(),
  sending: false,
  support: { unread: 0, online: false },
});

const byRecent = (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
const sameThread = (thread, { scope, key }) => thread.scope === scope && thread.key === (key ?? null);
const peerKey = (conversation) =>
  conversation.customer ? `customer:${conversation.customer._id}` : `seller:${conversation.seller?._id}`;

const appendMessage = (thread, message) => {
  if (thread.status !== "succeeded") return;
  if (!thread.messages.some((m) => m._id === message._id)) thread.messages.push(message);
};

export const chatReducer = createSlice({
  name: "chat",
  initialState: freshState(),
  reducers: {
    // Socket « chat:message » : { conversation, message }. role : rôle de l'utilisateur connecté.
    messageReceived: (state, { payload: { conversation, message, role } }) => {
      const { list, thread } = state;
      const isSupport = conversation.kind === "admin_seller";

      if (role === "seller" && isSupport) state.support.unread = conversation.unread;
      const listScope = isSupport ? "sellers" : "customers";
      if (list.scope === listScope && list.status === "succeeded") {
        const known = list.conversations.find((c) => c._id === conversation._id);
        if (known) {
          Object.assign(known, {
            lastMessage: conversation.lastMessage,
            lastMessageAt: conversation.lastMessageAt,
            unread: conversation.unread,
          });
          list.conversations.sort(byRecent);
        } else {
          list.status = "stale"; // nouvelle conversation : liste à recharger
        }
      }

      const threadMatches =
        thread.conversationId === conversation._id || (thread.scope === "support" && role === "seller" && isSupport);
      if (threadMatches) {
        thread.conversationId = conversation._id;
        appendMessage(thread, message);
      } else if (thread.scope === "sellers" && isSupport && !thread.conversationId) {
        thread.stale = true; // peut-être le vendeur affiché qui écrit pour la première fois
      }
    },
    // Socket « chat:read » : lue dans un autre onglet.
    conversationRead: (state, { payload }) => {
      const known = state.list.conversations.find((c) => c._id === payload.conversationId);
      if (known) known.unread = 0;
      if (state.thread.scope === "support" && state.thread.conversationId === payload.conversationId) {
        state.support.unread = 0;
      }
    },
    // Socket « chat:presence » : { key: "seller:<id>" | "customer:<id>" | "admin", online }
    presenceChanged: (state, { payload: { key, online } }) => {
      for (const conversation of state.list.conversations) {
        if (peerKey(conversation) === key) conversation.online = online;
      }
      if (key === "admin") state.support.online = online;
      if (state.thread.scope === "sellers" && key === `seller:${state.thread.key}`) state.thread.online = online;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(get_chat_conversations.pending, (state, { meta }) => {
        if (state.list.scope !== meta.arg) state.list = emptyList(meta.arg);
        if (state.list.status !== "succeeded") state.list.status = "loading";
        state.list.error = "";
      })
      .addCase(get_chat_conversations.fulfilled, (state, { payload, meta }) => {
        if (state.list.scope !== meta.arg) return;
        state.list.conversations = payload.conversations;
        state.list.status = "succeeded";
      })
      .addCase(get_chat_conversations.rejected, (state, { payload, meta }) => {
        if (state.list.scope !== meta.arg) return;
        state.list.status = "failed";
        state.list.error = payload?.error || "Impossible de charger les conversations";
      })

      .addCase(get_chat_messages.pending, (state, { meta }) => {
        const { scope, key, before } = meta.arg;
        if (before && sameThread(state.thread, meta.arg)) {
          state.thread.loadingOlder = true;
          return;
        }
        if (!sameThread(state.thread, meta.arg)) state.thread = emptyThread(scope, key ?? null);
        state.thread.status = state.thread.messages.length ? "succeeded" : "loading";
        state.thread.error = "";
        state.thread.requestId = meta.requestId;
      })
      .addCase(get_chat_messages.fulfilled, (state, { payload, meta }) => {
        const { scope, before } = meta.arg;
        const thread = state.thread;
        if (!sameThread(thread, meta.arg)) return;
        if (before) {
          thread.loadingOlder = false;
          const known = new Set(thread.messages.map((m) => m._id));
          thread.messages.unshift(...payload.messages.filter((m) => !known.has(m._id)));
          thread.hasMore = payload.hasMore;
          return;
        }
        if (meta.requestId !== thread.requestId) return;
        thread.messages = payload.messages;
        thread.hasMore = payload.hasMore;
        thread.status = "succeeded";
        thread.stale = false;
        if (scope === "customers") thread.conversationId = meta.arg.key;
        if (payload.conversationId !== undefined) thread.conversationId = payload.conversationId;
        if (payload.seller) thread.seller = payload.seller;
        if (payload.online !== undefined) thread.online = payload.online;
        if (scope === "support") state.support = { unread: payload.unread ?? 0, online: Boolean(payload.supportOnline) };
      })
      .addCase(get_chat_messages.rejected, (state, { payload, meta }) => {
        const thread = state.thread;
        if (!sameThread(thread, meta.arg)) return;
        if (meta.arg.before) {
          thread.loadingOlder = false;
          return;
        }
        if (meta.requestId !== thread.requestId) return;
        thread.status = "failed";
        thread.error = payload?.error || "Impossible de charger la conversation";
        thread.notFound = payload?.status === 404 || payload?.status === 400;
      })

      .addCase(send_chat_message.pending, (state) => {
        state.sending = true;
      })
      .addCase(send_chat_message.fulfilled, (state, { payload, meta }) => {
        state.sending = false;
        if (!sameThread(state.thread, meta.arg)) return;
        if (payload.conversationId) state.thread.conversationId = payload.conversationId;
        appendMessage(state.thread, payload.message);
      })
      .addCase(send_chat_message.rejected, (state) => {
        state.sending = false;
      })

      .addCase(mark_chat_read.fulfilled, (state, { meta }) => {
        const { scope, key } = meta.arg;
        if (scope === "support") {
          state.support.unread = 0;
          return;
        }
        const known = state.list.conversations.find((c) =>
          scope === "customers" ? c._id === key : c.seller?._id === key
        );
        if (known) known.unread = 0;
      })

      .addCase(get_support_status.fulfilled, (state, { payload }) => {
        state.support = { unread: payload.unread ?? 0, online: Boolean(payload.supportOnline) };
      })

      // Déconnexion : les messages appartenaient au compte précédent.
      .addCase(logout.fulfilled, () => freshState())
      .addCase(logout.rejected, () => freshState());
  },
});

export const { messageReceived, conversationRead, presenceChanged } = chatReducer.actions;

const sum = (conversations) => conversations.reduce((total, c) => total + (c.unread || 0), 0);
// Non-lus par entrée du menu (chemin → nombre).
export const selectChatBadges = (state) => {
  const { list, support } = state.chat;
  if (state.auth.role === "admin") {
    return { "/admin/dashboard/chat-seller": list.scope === "sellers" ? sum(list.conversations) : 0 };
  }
  return {
    "/seller/dashboard/chat-customer": list.scope === "customers" ? sum(list.conversations) : 0,
    "/seller/dashboard/chat-support": support.unread,
  };
};

export default chatReducer.reducer;
