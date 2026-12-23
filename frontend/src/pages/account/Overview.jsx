import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { get_orders } from "../../store/orderSlice";
import { FiHeart, FiPackage, FiShoppingCart } from "react-icons/fi";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const Tile = ({ icon: Icon, label, value, to }) => {
  const content = (
    <>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-xl text-brand-dark">
        <Icon aria-hidden="true" />
      </span>
      <span>
        <span className="block text-2xl font-bold text-slate-800">{value}</span>
        <span className="text-slate-600">{label}</span>
      </span>
    </>
  );
  const className = "flex items-center gap-4 rounded-md border border-slate-200 bg-white p-5";
  return to ? (
    <Link to={to} className={`${className} hover:border-brand hover:shadow-sm`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
};

// Accueil de l'espace client.
const Overview = () => {
  useDocumentTitle("Mon compte", { noindex: true });
  const userInfo = useSelector((state) => state.auth.userInfo);
  const cartCount = useSelector((state) => state.cart.cart?.count ?? 0);
  const wishlistCount = useSelector((state) => state.wishlist.productIds.length);
  const orders = useSelector((state) => state.order.list);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(get_orders(1));
  }, [dispatch]);

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold text-slate-700">Bonjour {userInfo.name} !</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Tile icon={FiShoppingCart} label="Dans le panier" value={cartCount} to="/cart" />
        <Tile icon={FiHeart} label="Produits enregistrés" value={wishlistCount} to="/account/wishlist" />
        <Tile icon={FiPackage} label="Commandes" value={orders.status === "succeeded" ? orders.total : "–"} to="/account/orders" />
      </div>
      <p className="text-slate-600">
        Continuez vos achats dans la{" "}
        <Link to="/shop" className="font-semibold text-brand hover:underline">
          boutique
        </Link>
        .
      </p>
    </div>
  );
};

export default Overview;
