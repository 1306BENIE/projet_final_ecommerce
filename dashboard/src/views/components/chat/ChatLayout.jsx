import React, { useState } from "react";
import { FaList } from "react-icons/fa";

// Cadre des écrans de messages : liste des conversations à gauche (tiroir sur
// mobile), en-tête et fil à droite. renderSidebar(close) : close referme le tiroir.
const ChatLayout = ({ title, renderSidebar, header, children }) => {
  const [showList, setShowList] = useState(false);
  const close = () => setShowList(false);

  return (
    <div className="px-2 lg:px-7 pt-5">
      <h1 className="text-[20px] font-bold mb-3">{title}</h1>
      <div className="bg-[#6a5fdf] px-4 py-4 rounded-md w-full h-[calc(100vh-180px)] min-h-[480px]">
        <div className="flex h-full w-full relative">
          {renderSidebar && (
            <div
              id="liste-conversations"
              className={`w-[280px] h-full absolute z-10 bg-[#6a5fdf] md:bg-transparent pr-2 transition-all md:left-0 md:relative md:visible ${
                showList ? "left-0 visible shadow-xl" : "-left-[336px] invisible"
              }`}
            >
              {renderSidebar(close)}
            </div>
          )}
          <div className={`w-full min-w-0 flex flex-col ${renderSidebar ? "md:w-[calc(100%-280px)] md:pl-4" : ""}`}>
            <div className="flex justify-between items-center gap-3 pb-3 min-h-[48px]">
              <div className="min-w-0">{header}</div>
              {renderSidebar && (
                <button
                  type="button"
                  onClick={() => setShowList(!showList)}
                  aria-expanded={showList}
                  aria-controls="liste-conversations"
                  aria-label={showList ? "Masquer les conversations" : "Afficher les conversations"}
                  className="w-[35px] h-[35px] shrink-0 flex md:hidden rounded-sm bg-blue-500 shadow-lg hover:shadow-blue-500/50 justify-center items-center text-white"
                >
                  <FaList />
                </button>
              )}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatLayout;
