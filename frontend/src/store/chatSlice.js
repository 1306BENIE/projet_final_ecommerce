import { createSlice } from "@reduxjs/toolkit";
import api from "../api/api";
import { isSessionExpired, sessionThunk } from "./sessionThunk";
import { logout } from "./authSlice";

// Messages entre le client et les boutiques. Les envois passent par l'API ;
// les messages reçus, les lectures et la présence arrivent par le socket
// (realtime/useChatSocket.js) et sont appliqués par les reducers ci-dessous.

export const MESSAGE_MAX = 1000;

export const get_conversations = sessionThunk(
  "chat/get_conversations",
  async () => (await api.get("/customer/chat/conversations")).data
);

// Ouvre (ou retrouve) la conversation avec une boutique → { conversation }
export const start_conversation = sessionThunk(
  "chat/start_conversation",
  async (sellerId) => (await api.post("/customer/chat/conversations", { sellerId })).data
);

// { messages, hasMore } ; before : _id du plus ancien message affiché.
export const get_messages = sessionThunk(
  "chat/get_messages",
  async ({ conversationId, before }) =>
    (await api.get(`/customer/chat/conversations/${conversationId}/messages`, { params: { before } })).data
);

export const send_message = sessionThunk(
  "chat/send_message",
  async ({ conversationId, text }) =>
    (await api.post(`/customer/chat/conversations/${conversationId}/messages`, { text })).data
);

export const mark_read = sessionThunk(
  "chat/mark_read",
  async (conversationId) => (await api.put(`/customer/chat/conversations/${conversationId}/read`)).data
);

// Toujours des objets NEUFS : un objet déjà placé dans l'état est gelé par Immer.
const emptyThread = (conversationId = null) => ({
  conversationId, // conversation affichée : les réponses d'une autre sont ignorées
  messages: [],
  hasMore: false,
  status: "idle",
  error: "",
  notFound: false,
  loadingOlder: false,
  requestId: null,
});
const freshState = () => ({
  conversations: [],
  status: "idle",
  error: "",
  thread: emptyThread(),
  sending: false,
  starting: false,
});

const byRecent = (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt);

// Met à jour l'aperçu d'une conversation connue (le serveur envoie ses champs).
const applySummary = (state, summary) => {
  const conversation = state.conversations.find((c) => c._id === summary._id);
  if (!conversation) return false;
  Object.assign(conversation, {
    lastMessage: summary.lastMessage,
    lastMessageAt: summary.lastMessageAt,
    unread: summary.unread,
  });
  state.conversations.sort(byRecent);
  return true;
};

const appendMessage = (thread, message) => {
  if (thread.conversationId !== message.conversationId || thread.status !== "succeeded") return;
  // Le même message arrive par la réponse de l'API ET par le socket.
  if (!thread.messages.some((m) => m._id === message._id)) thread.messages.push(message);
};

const chatSlice = createSlice({
  name: "chat",
  initialState: freshState(),
  reducers: {
    // Socket « chat:message » : { conversation, message }
    messageReceived: (state, { payload }) => {
      if (!applySummary(state, payload.conversation)) state.status = "stale"; // inconnue : liste à recharger
      appendMessage(state.thread, payload.message);
    },
    // Socket « chat:read » : lue dans un autre onglet.
    conversationRead: (state, { payload }) => {
      const conversation = state.conversations.find((c) => c._id === payload.conversationId);
      if (conversation) conversation.unread = 0;
    },
    // Socket « chat:presence » : { key: "seller:<id>", online }
    presenceChanged: (state, { payload }) => {
      for (const conversation of state.conversations) {
        if (conversation.seller && `seller:${conversation.seller._id}` === payload.key) {
          conversation.online = payload.online;
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(get_conversations.pending, (state) => {
        if (state.status !== "succeeded") state.status = "loading";
        state.error = "";
      })
      .addCase(get_conversations.fulfilled, (state, { payload }) => {
        state.conversations = payload.conversations;
        state.status = "succeeded";
      })
      .addCase(get_conversations.rejected, (state, { payload }) => {
        state.status = "failed";
        state.error = payload?.error || "Impossible de charger vos messages";
      })

      .addCase(start_conversation.pending, (state) => {
        state.starting = true;
      })
      .addCase(start_conversation.fulfilled, (state, { payload }) => {
        state.starting = false;
        const { conversation } = payload;
        if (!state.conversations.some((c) => c._id === conversation._id)) {
          state.conversations.unshift(conversation);
          state.conversations.sort(byRecent);
        }
      })
      .addCase(start_conversation.rejected, (state) => {
        state.starting = false;
      })

      .addCase(get_messages.pending, (state, { meta }) => {
        const { conversationId, before } = meta.arg;
        if (before && conversationId === state.thread.conversationId) {
          state.thread.loadingOlder = true;
          return;
        }
        // Autre conversation (ou rechargement) : rien de l'ancienne ne reste affiché.
        if (conversationId !== state.thread.conversationId) state.thread = emptyThread(conversationId);
        state.thread.status = state.thread.messages.length ? "succeeded" : "loading";
        state.thread.error = "";
        state.thread.requestId = meta.requestId;
      })
      .addCase(get_messages.fulfilled, (state, { payload, meta }) => {
        const { conversationId, before } = meta.arg;
        const thread = state.thread;
        if (conversationId !== thread.conversationId) return;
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
      })
      .addCase(get_messages.rejected, (state, { payload, meta }) => {
        const { conversationId, before } = meta.arg;
        const thread = state.thread;
        if (conversationId !== thread.conversationId) return;
        if (before) {
          thread.loadingOlder = false;
          return;
        }
        if (meta.requestId !== thread.requestId) return;
        thread.status = "failed";
        thread.error = payload?.error || "Impossible de charger la conversation";
        thread.notFound = payload?.status === 404 || payload?.status === 400;
      })

      .addCase(send_message.pending, (state) => {
        state.sending = true;
      })
      .addCase(send_message.fulfilled, (state, { payload }) => {
        state.sending = false;
        appendMessage(state.thread, payload.message);
      })
      .addCase(send_message.rejected, (state) => {
        state.sending = false;
      })

      .addCase(mark_read.fulfilled, (state, { meta }) => {
        const conversation = state.conversations.find((c) => c._id === meta.arg);
        if (conversation) conversation.unread = 0;
      })

      // Déconnexion ou session expirée : les messages appartenaient au compte précédent.
      .addCase(logout.fulfilled, () => freshState())
      .addMatcher(isSessionExpired, () => freshState());
  },
});

export const { messageReceived, conversationRead, presenceChanged } = chatSlice.actions;

export const selectUnreadTotal = (state) => state.chat.conversations.reduce((sum, c) => sum + (c.unread || 0), 0);

export default chatSlice.reducer;
