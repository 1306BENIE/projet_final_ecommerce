import { Link } from "react-router-dom";
import useDocumentTitle from "../hooks/useDocumentTitle";

const NotFound = () => {
  useDocumentTitle("Page introuvable", { noindex: true });
  return (
    <div className="page flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-6xl font-bold text-brand">404</p>
      <h1 className="text-2xl font-bold text-slate-700">Page introuvable</h1>
      <p className="text-slate-500">L&apos;adresse demandée n&apos;existe pas ou a été déplacée.</p>
      <div className="flex gap-3">
        <Link to="/" className="rounded-md bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark">
          Accueil
        </Link>
        <Link to="/shop" className="rounded-md border border-slate-300 px-5 py-2 font-semibold text-slate-600 hover:bg-slate-100">
          Boutique
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
