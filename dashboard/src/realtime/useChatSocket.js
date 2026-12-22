import { useEffect } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { createSocket } from "./socket";
import {
  conversationRead,
  get_chat_conversations,
  get_chat_messages,
  get_support_status,
  messageReceived,
  presenceChanged,
} from "../store/Reducers/chatReducer";

// Connexion temps réel de l'admin ou du vendeur connecté (MainLayout).
// À chaque (re)connexion : compteurs du menu et fil affiché rechargés, rien
// n'est perdu des messages arrivés pendant une coupure.
const useChatSocket = () => {
  const dispatch = useDispatch();
  const store = useStore();
  const userId = useSelector((state) => state.auth.userInfo?._id);
  const role = useSelector((state) => state.auth.role);
  const sellerActive = useSelector((state) => state.auth.userInfo?.status === "active");
  const listStatus = useSelector((state) => state.chat.list.status);
  const listScope = useSelector((state) => state.chat.list.scope);

  useEffect(() => {
    if (!userId || !role) return undefined;
    const socket = createSocket();
    const refresh = () => {
      if (role === "admin") dispatch(get_chat_conversations("sellers"));
      if (role === "seller") {
        dispatch(get_support_status());
        if (sellerActive) dispatch(get_chat_conversations("customers"));
      }
      const { scope, key, status } = store.getState().chat.thread;
      if (scope && status !== "idle") dispatch(get_chat_messages({ scope, key }));
    };
    socket.on("connect", refresh);
    socket.on("chat:message", (payload) => dispatch(messageReceived({ ...payload, role })));
    socket.on("chat:read", (payload) => dispatch(conversationRead(payload)));
    socket.on("chat:presence", (payload) => dispatch(presenceChanged(payload)));
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [dispatch, store, userId, role, sellerActive]);

  // Message d'une conversation inconnue : liste rechargée.
  useEffect(() => {
    if (userId && listScope && listStatus === "stale") dispatch(get_chat_conversations(listScope));
  }, [dispatch, userId, listScope, listStatus]);
};

export default useChatSocket;
