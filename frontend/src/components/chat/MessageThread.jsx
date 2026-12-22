import { Fragment, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import ShopAvatar from "./ShopAvatar";
import { dayLabel, formatMessageTime, isSameDay } from "../../utils/chat";

// Fil d'une conversation : en-tête (boutique, présence), messages groupés par
// jour, bouton « messages précédents ». La saisie est passée en `composer`.
const MessageThread = ({ conversation, thread, onLoadOlder, onRetry, composer }) => {
  const listRef = useRef(null);
  const previous = useRef({ firstId: null, lastId: null, height: 0 });
  const shopName = conversation?.seller?.shopName || "Boutique";
  const { messages } = thread;

  // Nouveau message ou premier chargement : en bas. Anciens messages ajoutés en
  // haut : la position de lecture ne bouge pas.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const firstId = messages[0]?._id ?? null;
    const lastId = messages.at(-1)?._id ?? null;
    const before = previous.current;
    if (before.firstId && firstId !== before.firstId && lastId === before.lastId) {
      list.scrollTop += list.scrollHeight - before.height;
    } else if (lastId !== before.lastId) {
      list.scrollTop = list.scrollHeight;
    }
    previous.current = { firstId, lastId, height: list.scrollHeight };
  }, [messages]);

  return (
    <div className="flex h-[65vh] min-h-[24rem] flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <Link to="/account/messages" className="rounded p-1 text-slate-600 hover:bg-slate-100 md:hidden">
          <FiArrowLeft aria-hidden="true" />
          <span className="sr-only">Retour aux conversations</span>
        </Link>
        <ShopAvatar seller={conversation?.seller} online={conversation?.online} />
        <div className="min-w-0">
          <h3 className="truncate font-bold text-slate-800">{shopName}</h3>
          <p className="text-xs text-slate-500">{conversation?.online ? "En ligne" : "Hors ligne"}</p>
        </div>
      </div>

      {thread.status === "loading" && (
        <div role="status" className="flex flex-1 flex-col gap-3 p-4">
          <span className="sr-only">Chargement de la conversation…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-12 w-2/3 animate-pulse rounded-lg bg-slate-100 ${i % 2 ? "self-end" : ""}`} />
          ))}
        </div>
      )}

      {thread.status === "failed" && (
        <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-red-800">
          <p>{thread.error}</p>
          {thread.notFound ? (
            <Link to="/account/messages" className="font-semibold text-brand underline">
              Voir mes conversations
            </Link>
          ) : (
            <button type="button" onClick={onRetry} className="rounded-md bg-red-600 px-4 py-2 font-semibold text-white">
              Réessayer
            </button>
          )}
        </div>
      )}

      {thread.status === "succeeded" && (
        <div ref={listRef} className="flex-1 overflow-y-auto bg-slate-50 px-4 py-3">
          {thread.hasMore && (
            <div className="mb-3 text-center">
              <button
                type="button"
                onClick={onLoadOlder}
                disabled={thread.loadingOlder}
                className="rounded-full border border-slate-300 bg-white px-4 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-60"
              >
                {thread.loadingOlder ? "Chargement…" : "Messages précédents"}
              </button>
            </div>
          )}
          {messages.length === 0 ? (
            <p className="py-10 text-center text-slate-500">
              Posez votre question à {shopName} : disponibilité, livraison, taille…
            </p>
          ) : (
            <ol role="log" aria-label={`Messages avec ${shopName}`} aria-busy={thread.loadingOlder} className="flex flex-col gap-2">
              {messages.map((message, index) => {
                const mine = message.senderRole === "customer";
                const newDay = index === 0 || !isSameDay(messages[index - 1].createdAt, message.createdAt);
                return (
                  <Fragment key={message._id}>
                    {newDay && (
                      <li className="my-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {dayLabel(message.createdAt)}
                      </li>
                    )}
                    <li className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 shadow-sm ${
                          mine ? "rounded-br-none bg-brand text-white" : "rounded-bl-none bg-white text-slate-800"
                        }`}
                      >
                        <span className="sr-only">{mine ? "Vous" : shopName} : </span>
                        <p className="whitespace-pre-wrap break-words">{message.text}</p>
                        <time
                          dateTime={message.createdAt}
                          className={`mt-1 block text-right text-xs ${mine ? "text-white/80" : "text-slate-500"}`}
                        >
                          {formatMessageTime(message.createdAt)}
                        </time>
                      </div>
                    </li>
                  </Fragment>
                );
              })}
            </ol>
          )}
        </div>
      )}

      {thread.status === "succeeded" && composer}
    </div>
  );
};

export default MessageThread;
