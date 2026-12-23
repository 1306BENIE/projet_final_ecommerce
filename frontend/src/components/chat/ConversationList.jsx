import { Link } from "react-router-dom";
import ShopAvatar from "./ShopAvatar";
import { formatListDate, unreadLabel } from "../../utils/chat";

const previewOf = (conversation) => {
  const last = conversation.lastMessage;
  if (!last) return "Nouvelle conversation";
  return `${last.senderRole === "customer" ? "Vous : " : ""}${last.text}`;
};

// Conversations du client, la plus récente en haut.
const ConversationList = ({ conversations, activeId }) => (
  <ul className="flex flex-col divide-y divide-slate-100">
    {conversations.map((conversation) => {
      const active = conversation._id === activeId;
      const name = conversation.seller?.shopName || "Boutique supprimée";
      return (
        <li key={conversation._id}>
          <Link
            to={`/account/messages/${conversation._id}`}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 px-4 py-3 ${active ? "bg-brand-light" : "hover:bg-slate-50"}`}
          >
            <ShopAvatar seller={conversation.seller} online={conversation.online} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className={`truncate ${conversation.unread ? "font-bold" : "font-semibold"} text-slate-800`}>
                  {name}
                </span>
                <span className="shrink-0 text-xs text-slate-500">{formatListDate(conversation.lastMessageAt)}</span>
              </span>
              <span className={`block truncate text-sm ${conversation.unread ? "text-slate-800" : "text-slate-500"}`}>
                {previewOf(conversation)}
              </span>
              <span className="sr-only">
                {conversation.online ? ", en ligne" : ""}
                {conversation.unread ? `, ${unreadLabel(conversation.unread)}` : ""}
              </span>
            </span>
            {conversation.unread > 0 && (
              <span
                aria-hidden="true"
                className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white"
              >
                {conversation.unread > 99 ? "99+" : conversation.unread}
              </span>
            )}
          </Link>
        </li>
      );
    })}
  </ul>
);

export default ConversationList;
