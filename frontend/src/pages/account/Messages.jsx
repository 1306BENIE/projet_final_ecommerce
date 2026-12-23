import { useCallback, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { get_conversations, get_messages, mark_read, send_message } from "../../store/chatSlice";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import ConversationList from "../../components/chat/ConversationList";
import MessageThread from "../../components/chat/MessageThread";
import MessageComposer from "../../components/chat/MessageComposer";
import { EmptyMessage, ErrorMessage } from "../../components/ui/StatusMessage";

// Messages avec les boutiques : liste à gauche, conversation à droite
// (sur mobile, l'une OU l'autre). Les nouveaux messages arrivent en temps réel.
const Messages = () => {
  useDocumentTitle("Messages", { noindex: true });
  const dispatch = useDispatch();
  const { conversationId } = useParams();
  const { conversations, status, error, thread, sending } = useSelector((state) => state.chat);
  const active = conversations.find((c) => c._id === conversationId);
  const unread = active?.unread ?? 0;

  useEffect(() => {
    dispatch(get_conversations());
  }, [dispatch]);

  useEffect(() => {
    if (conversationId) dispatch(get_messages({ conversationId }));
  }, [dispatch, conversationId]);

  // Conversation ouverte et onglet visible : ses messages sont lus.
  const markRead = useCallback(() => {
    if (conversationId && unread > 0 && document.visibilityState === "visible") dispatch(mark_read(conversationId));
  }, [dispatch, conversationId, unread]);

  useEffect(() => {
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [markRead]);

  const send = async (text) => {
    try {
      await dispatch(send_message({ conversationId, text })).unwrap();
      return true;
    } catch (rejection) {
      toast.error(rejection?.error || "Message non envoyé, veuillez réessayer");
      return false;
    }
  };

  const loadOlder = () => dispatch(get_messages({ conversationId, before: thread.messages[0]?._id }));

  let content;
  if (status === "failed" && conversations.length === 0) {
    content = <ErrorMessage message={error} onRetry={() => dispatch(get_conversations())} />;
  } else if ((status === "idle" || status === "loading") && conversations.length === 0) {
    content = (
      <div role="status" className="h-[65vh] min-h-[24rem] animate-pulse rounded-md bg-slate-100">
        <span className="sr-only">Chargement des messages…</span>
      </div>
    );
  } else if (conversations.length === 0 && !conversationId) {
    content = (
      <EmptyMessage>
        <p className="mb-4">
          Aucune conversation pour l&apos;instant. Pour poser une question à une boutique, utilisez « Contacter le
          vendeur » sur la fiche d&apos;un de ses produits.
        </p>
        <Link to="/shop" className="font-semibold text-brand underline">
          Parcourir la boutique
        </Link>
      </EmptyMessage>
    );
  } else {
    content = (
      <div className="grid overflow-hidden rounded-md border border-slate-200 bg-white md:grid-cols-[18rem_1fr]">
        <nav
          aria-label="Conversations"
          className={`max-h-[65vh] overflow-y-auto border-slate-200 md:border-r ${conversationId ? "hidden md:block" : ""}`}
        >
          <ConversationList conversations={conversations} activeId={conversationId} />
        </nav>
        <div className={conversationId ? "min-w-0" : "hidden md:block"}>
          {conversationId ? (
            <MessageThread
              conversation={active}
              thread={thread}
              onLoadOlder={loadOlder}
              onRetry={() => dispatch(get_messages({ conversationId }))}
              composer={
                <MessageComposer
                  onSend={send}
                  sending={sending}
                  disabled={Boolean(active) && !active.seller}
                  disabledReason="Cette boutique n'existe plus : vous ne pouvez plus lui écrire."
                />
              }
            />
          ) : (
            <p className="flex h-full min-h-[24rem] items-center justify-center p-6 text-center text-slate-500">
              Choisissez une conversation pour l&apos;afficher.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="titre-messages">
      <h2 id="titre-messages" className="mb-6 text-2xl font-bold text-slate-700">
        Messages
      </h2>
      {content}
    </section>
  );
};

export default Messages;
