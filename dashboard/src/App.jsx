import React, { useEffect } from "react";
import Router from "./router/Router";
import "./App.css";
import publicRoutes from "./router/routes/publicRoutes";
import getRoutes from "./router/routes";
import { useDispatch } from "react-redux";
import { get_user_info } from "./store/Reducers/authReducer";

// Routes construites une seule fois, dès le premier rendu : une URL privée
// ouverte directement (/seller/dashboard/products) trouve tout de suite sa route.
const allRoutes = [...publicRoutes, getRoutes()];

const App = () => {
  const dispatch = useDispatch();

  // Au démarrage, on demande au serveur si une session (cookie) est active.
  useEffect(() => {
    dispatch(get_user_info());
  }, [dispatch]);

  return <Router allRoutes={allRoutes} />;
};

export default App;
