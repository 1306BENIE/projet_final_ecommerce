import { useId } from "react";

// Champ de formulaire avec libellé et message d'erreur reliés (lecteurs d'écran).
const TextField = ({ label, error, hint, className = "", ...inputProps }) => {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-semibold text-slate-700">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`rounded-md border px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ${
          error ? "border-red-500" : "border-slate-300"
        }`}
        {...inputProps}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

export default TextField;
