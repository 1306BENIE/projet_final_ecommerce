import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import store from "./store/index";
import PageLoader from "./views/components/PageLoader";
import "./index.css";
const App = lazy(() => import("./App"));

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <BrowserRouter>
    <Provider store={store}>
      <Suspense fallback={<PageLoader />}>
        <App />
      </Suspense>
      {/* Un seul conteneur de notifications pour toute l'application :
          les toasts restent visibles quand on change de page. */}
      <Toaster position="top-right" richColors closeButton />
    </Provider>
  </BrowserRouter>
);
