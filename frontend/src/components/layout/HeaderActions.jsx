import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { FiHeart, FiMessageCircle, FiShoppingCart, FiUser } from "react-icons/fi";
import { selectUnreadTotal } from "../../store/chatSlice";
import { unreadLabel } from "../../utils/chat";

const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

// Icône avec pastille de compteur. Le nombre fait partie du nom accessible.
const IconLink = ({ to, icon: Icon, label, count, countLabel = (n) => plural(n, "article") }) => (
  <Link
    to={to}
    aria-label={count > 0 ? `${label}, ${countLabel(count)}` : label}
    title={label}
    className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-700 hover:bg-brand-light hover:text-brand-dark"
  >
    <Icon aria-hidden="true" />
    {count > 0 && (
      <span
        aria-hidden="true"
        className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white"
      >
        {count > 99 ? "99+" : count}
      </span>
    )}
  </Link>
);

// Messages, liste de souhaits, panier et compte (en-tête).
const HeaderActions = () => {
  const userInfo = useSelector((state) => state.auth.userInfo);
  const cartCount = useSelector((state) => state.cart.cart?.count ?? 0);
  const wishlistCount = useSelector((state) => state.wishlist.productIds.length);
  const unreadCount = useSelector(selectUnreadTotal);

  return (
    <div className="flex items-center gap-3">
      {userInfo && (
        <IconLink
          to="/account/messages"
          icon={FiMessageCircle}
          label="Messages"
          count={unreadCount}
          countLabel={unreadLabel}
        />
      )}
      <IconLink to="/account/wishlist" icon={FiHeart} label="Liste de souhaits" count={userInfo ? wishlistCount : 0} />
      <IconLink to="/cart" icon={FiShoppingCart} label="Panier" count={userInfo ? cartCount : 0} />
      <Link
        to={userInfo ? "/account" : "/login"}
        className="flex items-center gap-2 rounded-full py-2 pl-2 pr-3 font-semibold text-slate-700 hover:bg-slate-100 hover:text-brand-dark"
      >
        <FiUser aria-hidden="true" className="text-lg" />
        <span className="max-w-[8rem] truncate text-sm">{userInfo ? userInfo.name.split(" ")[0] : "Connexion"}</span>
      </Link>
    </div>
  );
};

export default HeaderActions;
