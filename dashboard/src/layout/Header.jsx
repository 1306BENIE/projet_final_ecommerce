import React from "react";
import { FaList } from "react-icons/fa";
import { useSelector } from "react-redux";

const ROLE_LABELS = { admin: "Administrateur", seller: "Vendeur" };

const Header = ({ showSidebar, setShowSidebar }) => {
  const { userInfo } = useSelector((state) => state.auth);
  const avatar = userInfo?.image || (userInfo?.role === "admin" ? "/images/admin.jpg" : "/images/user.png");

  return (
    <header className="fixed top-0 left-0 w-full py-5 px-2 lg:px-7 z-40">
      <div className="ml-0 lg:ml-[260px] rounded-sm h-[65px] flex justify-between items-center bg-[#b1addf] px-5 transition-all">
        <button
          type="button"
          onClick={() => setShowSidebar(!showSidebar)}
          aria-label="Ouvrir le menu"
          className="w-[35px] flex lg:hidden h-[35px] rounded-sm bg-indigo-500 shadow-lg hover:shadow-indigo-500/50
          cursor-pointer justify-center items-center"
        >
          <FaList />
        </button>

        <div className="hidden md:block">
          <input
            className="px-3 py-2 outline-none border bg-transparent border-slate-700 rounded-md text-[#423d72]
          focus:border-indigo-300 overflow-hidden"
            type="text"
            name="search"
            aria-label="Rechercher"
            placeholder="Rechercher..."
          />
        </div>

        <div className="flex items-center justify-center gap-8 relative">
          <div className="flex justify-center items-center gap-3">
            <div className="flex justify-center items-center flex-col text-end">
              <h2 className="text-md font-bold">{userInfo?.name}</h2>
              <span className="text-[14px] w-full font-normal">
                {ROLE_LABELS[userInfo?.role] || ""}
              </span>
            </div>
            <img
              className="w-[45px] h-[45px] rounded-full object-cover overflow-hidden"
              src={avatar}
              alt={userInfo?.name ? `Photo de ${userInfo.name}` : "Photo de profil"}
            />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
