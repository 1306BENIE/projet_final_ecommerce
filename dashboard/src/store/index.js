import { configureStore } from "@reduxjs/toolkit";
import rootReducers from "./rootReducers";

const store = configureStore({
  reducer: rootReducers,
  // Outils Redux du navigateur uniquement en développement.
  devTools: process.env.NODE_ENV !== "production",
});

export default store;
