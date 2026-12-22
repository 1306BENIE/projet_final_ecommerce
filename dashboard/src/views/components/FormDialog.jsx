import React, { useEffect, useId, useRef, useState } from "react";
import { PropagateLoader } from "react-spinners";
import { OverrideStyle } from "../../utils/utils";

// Boîte de dialogue avec un champ texte (référence d'un paiement, motif d'un
// refus...). Même comportement que ConfirmDialog : Échap ou clic à côté pour
// annuler ; le focus va dans le champ à l'ouverture.
const FormDialog = ({
  open,
  title,
  message,
  label,
  placeholder = "",
  multiline = false,
  minLength = 1,
  maxLength = 300,
  confirmLabel = "Valider",
  tone = "primary",
  loading = false,
  onSubmit,
  onCancel,
}) => {
  const id = useId();
  const fieldRef = useRef(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  // Champ vidé et focus à chaque ouverture (pas à chaque rendu).
  useEffect(() => {
    if (!open) return;
    setValue("");
    setError("");
    fieldRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const text = value.trim();
    if (text.length < minLength) {
      setError(`${label} : au moins ${minLength} caractères.`);
      fieldRef.current?.focus();
      return;
    }
    setError("");
    onSubmit(text);
  };

  const Field = multiline ? "textarea" : "input";

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 px-4"
      onClick={() => !loading && onCancel()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={message ? `${id}-message` : undefined}
        noValidate
        onSubmit={submit}
        className="w-full max-w-[460px] rounded-md bg-white p-6 text-[#1f2937] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={`${id}-title`} className="mb-2 text-lg font-bold">
          {title}
        </h2>
        {message && (
          <p id={`${id}-message`} className="mb-4 text-sm text-[#4b5563]">
            {message}
          </p>
        )}
        <label htmlFor={`${id}-field`} className="mb-1 block text-sm font-semibold">
          {label}
        </label>
        <Field
          id={`${id}-field`}
          ref={fieldRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          disabled={loading}
          rows={multiline ? 3 : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full rounded-md border border-slate-300 px-3 py-2 focus:border-[#6a5fdf] focus:outline-none focus:ring-2 focus:ring-[#6a5fdf]/30"
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`min-w-[110px] rounded-md px-4 py-2 font-medium text-white disabled:opacity-70 ${
              tone === "primary" ? "bg-[#6a5fdf] hover:bg-[#574bd2]" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {loading ? <PropagateLoader color="#FFF" size={8} cssOverride={OverrideStyle} /> : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FormDialog;
