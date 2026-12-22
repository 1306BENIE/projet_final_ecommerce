import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_chat_conversations } from "../../store/Reducers/chatReducer";
import ChatLayout from "../components/chat/ChatLayout";
import ConversationSidebar from "../components/chat/ConversationSidebar";
import ChatThread from "../components/chat/ChatThread";
import ChatComposer from "../components/chat/ChatComposer";
import PeerHeader from "../components/chat/PeerHeader";
import useChatThread from "../components/chat/useChatThread";

const BASE = "/seller/dashboard/chat-customer";

const previewOf = (conversation) => {
  const last = conversation.lastMessage;
  if (!last) return "Nouvelle conversation";
  return `${last.senderRole === "seller" ? "Vous : " : ""}${last.text}`;
};

// Messages des clients de la boutique (ils écrivent depuis une fiche produit).
const SellerToCustomer = () => {
  const dispatch = useDispatch();
  const { conversationId } = useParams();
  const list = useSelector((state) => state.chat.list);
  const conversations = list.scope === "customers" ? list.conversations : [];
  const active = conversations.find((c) => c._id === conversationId);
  const { thread, sending, send, loadOlder, reload } = useChatThread("customers", conversationId, active?.unread ?? 0);
  const customerName = active?.customer?.name || "Client";

  useEffect(() => {
    dispatch(get_chat_conversations("customers"));
  }, [dispatch]);

  const items = conversations.map((c) => ({
    id: c._id,
    to: `${BASE}/${c._id}`,
    name: c.customer?.name || "Client",
    online: c.online,
    unread: c.unread,
    preview: previewOf(c),
    date: c.lastMessageAt,
  }));

  return (
    <ChatLayout
      title="Messages des clients"
      renderSidebar={(close) => (
        <ConversationSidebar
          title="Clients"
          items={items}
          activeId={conversationId}
          status={list.scope === "customers" ? list.status : "loading"}
          error={list.error}
          onRetry={() => dispatch(get_chat_conversations("customers"))}
          emptyText="Aucun message pour l'instant. Les clients vous écrivent depuis les fiches de vos produits."
          onSelect={close}
        />
      )}
      header={conversationId && active ? <PeerHeader name={customerName} online={active.online} /> : null}
    >
      {conversationId ? (
        <ChatThread
          thread={thread}
          myRole="seller"
          peerName={customerName}
          emptyText="Aucun message dans cette conversation."
          backTo={BASE}
          onLoadOlder={loadOlder}
          onRetry={reload}
          composer={<ChatComposer onSend={send} sending={sending} />}
        />
      ) : (
        <p className="flex-1 flex items-center justify-center text-center text-white px-4">
          Choisissez une conversation pour l'afficher.
        </p>
      )}
    </ChatLayout>
  );
};

export default SellerToCustomer;
