import { useEffect } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { createSocket } from "./socket";
import {
  conversationRead,
  get_conversations,
  get_messages,
  messageReceived,
  presenceChanged,
} from "../store/chatSlice";

// Connexion temps réel du client connecté, ouverte tant qu'il l'est (Layout).
// À chaque (re)connexion, la liste et la conversation affichée sont rechargées :
// rien n'est perdu des messages arrivés pendant une coupure.
const useChatSocket = () => {
  const dispatch = useDispatch();
  const store = useStore();
  const userId = useSelector((state) => state.auth.userInfo?._id);
  const listStatus = useSelector((state) => state.chat.status);

  useEffect(() => {
    if (!userId) return undefined;
    let socket = null;
    let cancelled = false; // déconnexion avant la fin du chargement du client socket
    createSocket().then((created) => {
      if (cancelled) return;
      socket = created;
      socket.on("connect", () => {
        dispatch(get_conversations());
        const { conversationId } = store.getState().chat.thread;
        if (conversationId) dispatch(get_messages({ conversationId }));
      });
      socket.on("chat:message", (payload) => dispatch(messageReceived(payload)));
      socket.on("chat:read", (payload) => dispatch(conversationRead(payload)));
      socket.on("chat:presence", (payload) => dispatch(presenceChanged(payload)));
      socket.connect();
    });
    return () => {
      cancelled = true;
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [dispatch, store, userId]);

  // Message d'une conversation inconnue (nouvelle, ouverte dans un autre onglet) : liste rechargée.
  useEffect(() => {
    if (userId && listStatus === "stale") dispatch(get_conversations());
  }, [dispatch, userId, listStatus]);
};

export default useChatSocket;
