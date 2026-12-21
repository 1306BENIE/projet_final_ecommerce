import { Link } from "react-router-dom";
import { IoIosArrowForward } from "react-icons/io";

// Bandeau de titre avec fil d'Ariane : [{ label, to? }] — le dernier élément est la page courante.
const PageBanner = ({ title, crumbs = [] }) => (
  <section className="bg-gradient-to-r from-brand-dark to-brand py-10 text-white">
    <div className="page flex flex-col items-center gap-2 text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      <nav aria-label="Fil d'Ariane">
        <ol className="flex flex-wrap items-center justify-center gap-2 text-sm text-white/90">
          <li>
            <Link to="/" className="hover:underline">
              Accueil
            </Link>
          </li>
          {crumbs.map((crumb, i) => (
            <li key={crumb.label} className="flex items-center gap-2">
              <IoIosArrowForward aria-hidden="true" />
              {crumb.to && i < crumbs.length - 1 ? (
                <Link to={crumb.to} className="hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  </section>
);

export default PageBanner;
