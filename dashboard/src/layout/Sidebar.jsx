import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BiLogOutCircle } from "react-icons/bi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import getNav from "../Navigation/index";
import { logout } from "../store/Reducers/authReducer";
import { selectChatBadges } from "../store/Reducers/chatReducer";
import { unreadLabel } from "../utils/chat";

const Sidebar = ({ showSidebar, setShowSidebar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { role } = useSelector((state) => state.auth);
  const badges = useSelector(selectChatBadges);

  const handleLogout = async () => {
    const loginPage = role === "admin" ? "/admin/login" : "/login";
    await dispatch(logout());
    toast.success("Vous êtes déconnecté");
    navigate(loginPage, { replace: true });
  };

  const { pathname } = useLocation();
  const [allNav, setAllNav] = useState([]);

  useEffect(() => {
    const navs = getNav(role);
    setAllNav(navs);
  }, [role]);
  // console.log(allNav);

  return (
    <div>
      <div
        onClick={() => setShowSidebar(false)}
        className={`fixed duration-200 ${
          !showSidebar ? "invisible" : "visible"
        } w-screen h-screen bg-[#8cbce780] top-0 left-0 z-10`}
      ></div>

      <aside
        aria-label="Barre latérale"
        className={`w-[260px] fixed bg-[#e6e7fb] z-50 top-0 h-screen shadow-[0_0_15px_0_rgba(34_41_47_/_5%)] transition-all
          ${showSidebar ? "left-0" : "-left-[260px] lg:left-0"}`}
      >
        <div className="h-[70px] flex justify-center items-center">
          <Link to="/" className="w-[180px] h-[50px]">
            <img
              className="w-full h-full"
              src="/images/logo.png"
              alt="Easy Shop, tableau de bord"
            />
          </Link>
        </div>

        <nav aria-label="Menu principal" className="px-[16px]">
          <ul>
            {allNav.map((nav, i) => (
              <li key={i}>
                <Link
                  to={nav.path}
                  aria-current={pathname === nav.path ? "page" : undefined}
                  className={`${
                    pathname === nav.path
                      ? "bg-blue-600 shadow-indigo-500/50 text-white duration-500"
                      : "text-[#030811] font-bold duration-200 "
                  } px-[12px]  py-[9px] rounded-sm flex
                      justify-start items-center gap-[12px] hover:pl-4 transition-all w-full mb-1`}
                >
                  <span>{nav.icon}</span>
                  <span>{nav.title}</span>
                  {badges[nav.path] > 0 && (
                    <span className="ml-auto min-w-[20px] h-[20px] px-1 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center">
                      <span aria-hidden="true">{badges[nav.path] > 99 ? "99+" : badges[nav.path]}</span>
                      <span className="sr-only">{unreadLabel(badges[nav.path])}</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[#030811] font-bold duration-200 px-[12px]  py-[9px] rounded-sm flex
                justify-start items-center gap-[12px] hover:pl-4 transition-all w-full mb-1"
              >
                <span>
                  <BiLogOutCircle />
                </span>
                <span>Déconnexion</span>
              </button>
            </li>
          </ul>
        </nav>
      </aside>
    </div>
  );
};

export default Sidebar;
