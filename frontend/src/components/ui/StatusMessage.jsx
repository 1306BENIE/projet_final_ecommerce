// États communs des écrans qui appellent l'API : erreur (avec « Réessayer »)
// et liste vide. Le chargement utilise des squelettes (Skeletons.jsx).
export const ErrorMessage = ({ message, onRetry }) => (
  <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-6 text-center text-red-800">
    <p className="mb-3">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700"
      >
        Réessayer
      </button>
    )}
  </div>
);

export const EmptyMessage = ({ children }) => (
  <div className="rounded-md border border-dashed border-slate-300 p-8 text-center text-slate-500">{children}</div>
);
