import React, { Fragment, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { dayLabel, formatMessageTime, isSameDay } from "../../../utils/chat";

// Fil d'une conversation : messages groupés par jour, « messages précédents »,
// puis la zone de saisie (composer). myRole : rôle de l'utilisateur connecté
// (ses messages à droite) ; peerName : nom de l'interlocuteur.
const ChatThread = ({ thread, myRole, peerName, emptyText, backTo, onLoadOlder, onRetry, composer }) => {
  const listRef = useRef(null);
  const previous = useRef({ firstId: null, lastId: null, height: 0 });
  const { messages } = thread;

  // Nouveau message ou premier chargement : en bas. Anciens messages ajoutés
  // en haut : la position de lecture ne bouge pas.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const firstId = messages[0]?._id ?? null;
    const lastId = messages[messages.length - 1]?._id ?? null;
    const before = previous.current;
    if (before.firstId && firstId !== before.firstId && lastId === before.lastId) {
      list.scrollTop += list.scrollHeight - before.height;
    } else if (lastId !== before.lastId) {
      list.scrollTop = list.scrollHeight;
    }
    previous.current = { firstId, lastId, height: list.scrollHeight };
  }, [messages]);

  if (thread.status === "failed") {
    return (
      <div role="alert" className="flex-1 flex flex-col items-center justify-center gap-3 text-center text-white p-6">
        <p>{thread.error}</p>
        {thread.notFound ? (
          <Link to={backTo} className="underline font-semibold">
            Retour aux conversations
          </Link>
        ) : (
          <button type="button" onClick={onRetry} className="underline font-semibold">
            Réessayer
          </button>
        )}
      </div>
    );
  }

  if (thread.status !== "succeeded") {
    return (
      <p role="status" className="flex-1 flex items-center justify-center text-white">
        Chargement de la conversation…
      </p>
    );
  }

  return (
    <>
      <div ref={listRef} className="flex-1 min-h-0 bg-[#475569] rounded-md p-3 overflow-y-auto">
        {thread.hasMore && (
          <div className="text-center mb-3">
            <button
              type="button"
              onClick={onLoadOlder}
              disabled={thread.loadingOlder}
              className="px-4 py-1 rounded-full bg-white text-slate-800 text-sm hover:bg-slate-100 disabled:opacity-60"
            >
              {thread.loadingOlder ? "Chargement…" : "Messages précédents"}
            </button>
          </div>
        )}
        {messages.length === 0 ? (
          <p className="h-full flex items-center justify-center text-center text-white px-4">{emptyText}</p>
        ) : (
          <ol role="log" aria-label={`Messages avec ${peerName}`} aria-busy={thread.loadingOlder} className="flex flex-col gap-2">
            {messages.map((message, index) => {
              const mine = message.senderRole === myRole;
              const newDay = index === 0 || !isSameDay(messages[index - 1].createdAt, message.createdAt);
              return (
                <Fragment key={message._id}>
                  {newDay && (
                    <li className="text-center text-xs font-semibold uppercase tracking-wide text-slate-200 my-2">
                      {dayLabel(message.createdAt)}
                    </li>
                  )}
                  <li className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-md px-3 py-2 shadow-md ${
                        mine ? "bg-blue-600 text-white rounded-br-none" : "bg-white text-slate-800 rounded-bl-none"
                      }`}
                    >
                      <span className="sr-only">{mine ? "Vous" : peerName} : </span>
                      <p className="whitespace-pre-wrap break-words">{message.text}</p>
                      <time
                        dateTime={message.createdAt}
                        className={`block text-right text-xs mt-1 ${mine ? "text-blue-100" : "text-slate-500"}`}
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
      <div className="pt-3">{composer}</div>
    </>
  );
};

export default ChatThread;
