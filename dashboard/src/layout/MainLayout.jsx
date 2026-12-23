import React, { useState } from "react";
import Header from "./Header";
import Sidebar from "./Sidebar";
import { Outlet } from "react-router-dom";
import useChatSocket from "../realtime/useChatSocket";

const MainLayout = () => {
  const [showSidebar, setShowSidebar] = useState(false);
  // Messages en temps réel (et non-lus du menu) tant que l'utilisateur est connecté.
  useChatSocket();

  return (
    <div className="min-h-screen w-full bg-[#cdcae9]">
      {/* Lien d’évitement : visible au premier Tab, il saute le menu. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[1000] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-[#030811] focus:shadow-lg"
      >
        Aller au contenu
      </a>
      <Header showSidebar={showSidebar} setShowSidebar={setShowSidebar} />
      <Sidebar showSidebar={showSidebar} setShowSidebar={setShowSidebar} />
      <main id="contenu" tabIndex={-1} className="ml-0 lg:ml-[260px] pt-[95px] transition-all outline-none">
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;
