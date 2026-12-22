import React, { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_chat_conversations } from "../../store/Reducers/chatReducer";
import { statusLabel } from "../../utils/sellerStatus";
import ChatLayout from "../components/chat/ChatLayout";
import ConversationSidebar from "../components/chat/ConversationSidebar";
import ChatThread from "../components/chat/ChatThread";
import ChatComposer from "../components/chat/ChatComposer";
import PeerHeader from "../components/chat/PeerHeader";
import useChatThread from "../components/chat/useChatThread";

const BASE = "/admin/dashboard/chat-seller";

const previewOf = (conversation) => {
  const last = conversation.lastMessage;
  if (!last) return "Nouvelle conversation";
  return `${last.senderRole === "admin" ? "Support : " : ""}${last.text}`;
};

const sellerName = (seller) => seller?.shopName || seller?.name || "Vendeur";

// Support vendeurs : une conversation par vendeur, partagée par tous les admins.
// Pour écrire le premier, ouvrir la fiche du vendeur puis « Contacter ».
const ChatSeller = () => {
  const dispatch = useDispatch();
  const { sellerId } = useParams();
  const list = useSelector((state) => state.chat.list);
  const conversations = list.scope === "sellers" ? list.conversations : [];
  const active = conversations.find((c) => c.seller?._id === sellerId);
  const { thread, sending, send, loadOlder, reload } = useChatThread("sellers", sellerId, active?.unread ?? 0);
  const seller = thread.seller || active?.seller;

  useEffect(() => {
    dispatch(get_chat_conversations("sellers"));
  }, [dispatch]);

  const items = conversations.map((c) => ({
    id: c.seller._id,
    to: `${BASE}/${c.seller._id}`,
    name: sellerName(c.seller),
    image: c.seller.image,
    online: c.online,
    unread: c.unread,
    preview: previewOf(c),
    date: c.lastMessageAt,
  }));

  return (
    <ChatLayout
      title="Support vendeurs"
      renderSidebar={(close) => (
        <ConversationSidebar
          title="Vendeurs"
          items={items}
          activeId={sellerId}
          status={list.scope === "sellers" ? list.status : "loading"}
          error={list.error}
          onRetry={() => dispatch(get_chat_conversations("sellers"))}
          emptyText="Aucune conversation. Pour écrire à un vendeur, ouvrez sa fiche puis « Contacter »."
          onSelect={close}
        />
      )}
      header={
        sellerId && seller ? (
          <div className="flex items-center gap-4">
            <PeerHeader
              name={sellerName(seller)}
              image={seller.image}
              online={thread.status === "succeeded" ? thread.online : Boolean(active?.online)}
              detail={`${seller.email || ""} · ${statusLabel(seller.status)}`}
            />
            <Link to={`/admin/dashboard/seller/details/${seller._id}`} className="hidden lg:inline text-white underline text-sm">
              Fiche du vendeur
            </Link>
          </div>
        ) : null
      }
    >
      {sellerId ? (
        <ChatThread
          thread={thread}
          myRole="admin"
          peerName={sellerName(seller)}
          emptyText="Aucun message : écrivez le premier."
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

export default ChatSeller;
