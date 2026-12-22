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
      <Header showSidebar={showSidebar} setShowSidebar={setShowSidebar} />
      <Sidebar showSidebar={showSidebar} setShowSidebar={setShowSidebar} />
      <div className="ml-0 lg:ml-[260px] pt-[95px] transition-all">
        <Outlet />
      </div>
    </div>
  );
};

export default MainLayout;
