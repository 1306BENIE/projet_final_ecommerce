// Cadre des pages Connexion et Inscription.
const AuthCard = ({ title, subtitle, children, footer }) => (
  <div className="page flex justify-center py-12">
    <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
      <div className="mt-6">{children}</div>
      {footer && <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">{footer}</div>}
    </div>
  </div>
);

export default AuthCard;
