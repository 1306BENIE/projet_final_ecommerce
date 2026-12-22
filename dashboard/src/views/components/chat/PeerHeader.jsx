import React from "react";
import ChatAvatar from "./ChatAvatar";

// En-tête du fil : interlocuteur, présence, et détail éventuel (email, statut…).
const PeerHeader = ({ name, image, online, detail }) => (
  <div className="flex items-center gap-3 text-white">
    <ChatAvatar name={name} image={image} online={online} size="w-[45px] h-[45px]" />
    <div className="min-w-0">
      <h2 className="font-semibold text-base truncate">{name}</h2>
      <p className="text-xs text-indigo-100">
        {online ? "En ligne" : "Hors ligne"}
        {detail ? ` · ${detail}` : ""}
      </p>
    </div>
  </div>
);

export default PeerHeader;
