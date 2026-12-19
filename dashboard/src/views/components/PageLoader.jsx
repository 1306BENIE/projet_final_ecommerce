import React from "react";
import { PropagateLoader } from "react-spinners";

// Affiché pendant la vérification de session et le chargement des pages.
const PageLoader = () => (
  <div
    className="w-full min-h-screen flex justify-center items-center bg-[#cdcae9]"
    role="status"
    aria-label="Chargement"
  >
    <PropagateLoader color="#6a5fdf" />
  </div>
);

export default PageLoader;
