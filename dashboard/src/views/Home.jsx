import React from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import PageLoader from "./components/PageLoader";

// Page d'accueil "/" : redirige vers le bon tableau de bord selon le rôle.
const Home = () => {
  const { authChecked, role } = useSelector((state) => state.auth);
  if (!authChecked) return <PageLoader />;
  if (role === "seller") return <Navigate to="/seller/dashboard" replace />;
  if (role === "admin") return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/login" replace />;
};

export default Home;
