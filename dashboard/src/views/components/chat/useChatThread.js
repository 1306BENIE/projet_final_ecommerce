import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { get_chat_messages, mark_chat_read, send_chat_message } from "../../../store/Reducers/chatReducer";

// Fil pas encore chargé (ou celui d'avant, pendant un changement de conversation).
const LOADING = { status: "loading", messages: [], hasMore: false };

// Chargement, lecture et envoi d'un fil (scope, key). unread : non-lus affichés
// pour ce fil ; ils sont marqués lus tant que le fil est ouvert et l'onglet visible.
const useChatThread = (scope, key, unread) => {
  const dispatch = useDispatch();
  const stored = useSelector((state) => state.chat.thread);
  const thread = stored.scope === scope && stored.key === (key ?? null) ? stored : LOADING;
  const sending = useSelector((state) => state.chat.sending);
  const enabled = scope === "support" || Boolean(key);

  const load = useCallback(() => {
    if (enabled) dispatch(get_chat_messages({ scope, key }));
  }, [dispatch, enabled, scope, key]);

  useEffect(load, [load]);

  // Message d'un fil qu'on n'avait pas pu rattacher (premier message du vendeur affiché).
  useEffect(() => {
    if (stored.stale) load();
  }, [stored.stale, load]);

  const markRead = useCallback(() => {
    if (enabled && unread > 0 && document.visibilityState === "visible") dispatch(mark_chat_read({ scope, key }));
  }, [dispatch, enabled, scope, key, unread]);

  useEffect(() => {
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [markRead]);

  const send = async (text) => {
    try {
      await dispatch(send_chat_message({ scope, key, text })).unwrap();
      return true;
    } catch (rejection) {
      toast.error(rejection?.error || "Message non envoyé, veuillez réessayer");
      return false;
    }
  };

  const loadOlder = () => dispatch(get_chat_messages({ scope, key, before: thread.messages[0]?._id }));

  return { thread, sending, send, loadOlder, reload: load };
};

export default useChatThread;
