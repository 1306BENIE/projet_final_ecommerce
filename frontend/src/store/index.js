import { configureStore } from "@reduxjs/toolkit";
import home from "./homeSlice";
import catalog from "./catalogSlice";
import product from "./productSlice";

const store = configureStore({
  reducer: { home, catalog, product },
});

export default store;
