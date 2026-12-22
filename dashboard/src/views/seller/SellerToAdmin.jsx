import React from "react";
import { useSelector } from "react-redux";
import ChatLayout from "../components/chat/ChatLayout";
import ChatThread from "../components/chat/ChatThread";
import ChatComposer from "../components/chat/ChatComposer";
import PeerHeader from "../components/chat/PeerHeader";
import useChatThread from "../components/chat/useChatThread";

// Conversation du vendeur avec l'équipe admin (une seule, partagée par tous les
// admins). Ouverte à tout vendeur, même en attente de validation ou désactivé.
const SellerToAdmin = () => {
  const support = useSelector((state) => state.chat.support);
  const { thread, sending, send, loadOlder, reload } = useChatThread("support", null, support.unread);

  return (
    <ChatLayout
      title="Assistance"
      header={<PeerHeader name="Équipe support" image="/images/admin.jpg" online={support.online} />}
    >
      <ChatThread
        thread={thread}
        myRole="seller"
        peerName="l'équipe support"
        emptyText="Une question sur votre compte, vos produits ou vos paiements ? Écrivez à l'équipe : elle vous répondra ici."
        backTo="/seller/dashboard"
        onLoadOlder={loadOlder}
        onRetry={reload}
        composer={<ChatComposer onSend={send} sending={sending} />}
      />
    </ChatLayout>
  );
};

export default SellerToAdmin;
