import React, { useEffect, useState } from "react";
import Router from "./router/Router";
import "./App.css";
import publicRoutes from "./router/routes/publicRoutes";
import getRoutes from "./router/routes";
import { useDispatch } from "react-redux";
import { get_user_info } from "./store/Reducers/authReducer";

const App = () => {
  const dispatch = useDispatch();
  const [allRoutes, setAllRoutes] = useState([...publicRoutes]);

  useEffect(() => {
    const routes = getRoutes();
    setAllRoutes([...publicRoutes, routes]);
  }, []);

  // Au démarrage, on demande au serveur si une session (cookie) est active.
  useEffect(() => {
    dispatch(get_user_info());
  }, [dispatch]);

  return <Router allRoutes={allRoutes} />;
};

export default App;
