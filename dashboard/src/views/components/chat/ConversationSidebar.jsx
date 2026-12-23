import React from "react";
import { Link } from "react-router-dom";
import ChatAvatar from "./ChatAvatar";
import { formatListDate, unreadLabel } from "../../../utils/chat";

// Liste des conversations (la plus récente en haut).
// items : [{ id, to, name, image, online, unread, preview, date }]
const ConversationSidebar = ({ title, items, activeId, status, error, onRetry, emptyText, onSelect }) => {
  let body;
  if (status === "failed" && items.length === 0) {
    body = (
      <div role="alert" className="p-3 text-sm">
        <p className="mb-2">{error}</p>
        <button type="button" onClick={onRetry} className="underline font-semibold">
          Réessayer
        </button>
      </div>
    );
  } else if ((status === "idle" || status === "loading") && items.length === 0) {
    body = (
      <p role="status" className="p-3 text-sm">
        Chargement…
      </p>
    );
  } else if (items.length === 0) {
    body = <p className="p-3 text-sm">{emptyText}</p>;
  } else {
    body = (
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <Link
                to={item.to}
                onClick={onSelect}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 px-2 py-2 rounded-md text-white ${
                  active ? "bg-[#8288ed]" : "hover:bg-[#7a70e6]"
                }`}
              >
                <ChatAvatar name={item.name} image={item.image} online={item.online} />
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between items-baseline gap-2">
                    <span className={`truncate ${item.unread ? "font-bold" : "font-semibold"}`}>{item.name}</span>
                    <span className="shrink-0 text-xs opacity-90">{formatListDate(item.date)}</span>
                  </span>
                  <span className="block truncate text-sm opacity-90">{item.preview}</span>
                  <span className="sr-only">
                    {item.online ? ", en ligne" : ""}
                    {item.unread ? `, ${unreadLabel(item.unread)}` : ""}
                  </span>
                </span>
                {item.unread > 0 && (
                  <span
                    aria-hidden="true"
                    className="min-w-[20px] h-[20px] px-1 rounded-full bg-red-600 text-xs font-bold flex items-center justify-center"
                  >
                    {item.unread > 99 ? "99+" : item.unread}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <nav aria-label={title} className="h-full overflow-y-auto">
      <h2 className="text-white text-lg font-semibold px-2 pb-3">{title}</h2>
      {body}
    </nav>
  );
};

export default ConversationSidebar;
