import React, { Suspense } from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import PageLoader from "../../views/components/PageLoader";

// Règles d'accès décrites dans adminRoutes.js / sellerRoutes.js :
// - role       : rôle exigé ("admin" | "seller")
// - ability    : page réservée à un rôle mais sans contrainte de statut
// - status     : statut vendeur exigé ("active")
// - visibility : statuts vendeur autorisés (["active", "deactive", ...])
// Rappel : ce contrôle ne sert qu'à l'interface. La vraie sécurité est
// appliquée par le backend sur chaque route de l'API.
const accountPage = (status) =>
  status === "deactive" ? "/seller/account-deactive" : "/seller/account-pending";

const ProtectRoute = ({ route, children }) => {
  const { authChecked, userInfo } = useSelector((state) => state.auth);
  const page = <Suspense fallback={<PageLoader />}>{children}</Suspense>;

  if (!authChecked) return <PageLoader />;
  if (!userInfo) return <Navigate to="/login" replace />;

  const requiredRole = route.role || route.ability;
  if (requiredRole && userInfo.role !== requiredRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (route.status && userInfo.status !== route.status) {
    return <Navigate to={accountPage(userInfo.status)} replace />;
  }
  if (route.visibility && !route.visibility.includes(userInfo.status)) {
    return <Navigate to={accountPage(userInfo.status)} replace />;
  }

  return page;
};

export default ProtectRoute;
