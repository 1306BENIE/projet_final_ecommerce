import { configureStore } from "@reduxjs/toolkit";
import home from "./homeSlice";
import catalog from "./catalogSlice";
import product from "./productSlice";
import auth from "./authSlice";
import cart from "./cartSlice";
import wishlist from "./wishlistSlice";

const store = configureStore({
  reducer: { home, catalog, product, auth, cart, wishlist },
});

export default store;
