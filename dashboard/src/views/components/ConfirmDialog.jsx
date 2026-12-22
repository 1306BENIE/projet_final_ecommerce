import React, { useEffect, useRef } from "react";
import { PropagateLoader } from "react-spinners";
import { OverrideStyle } from "../../utils/utils";

// Boîte de confirmation accessible (remplace window.confirm) :
// focus sur « Annuler » à l'ouverture, Échap pour fermer, clic hors de la boîte pour annuler.
// tone : "danger" (rouge, par défaut) pour une suppression, "primary" pour une action normale.
const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = "Confirmer",
  loading = false,
  tone = "danger",
  onConfirm,
  onCancel,
}) => {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 px-4"
      onClick={() => !loading && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-[420px] rounded-md bg-white p-6 text-[#1f2937] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-dialog-title" className="mb-2 text-lg font-bold">
          {title}
        </h2>
        <p id="confirm-dialog-message" className="mb-6 text-sm text-[#4b5563]">
          {message}
        </p>
        <div className="flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`min-w-[110px] rounded-md px-4 py-2 font-medium text-white disabled:opacity-70 ${
              tone === "primary" ? "bg-[#6a5fdf] hover:bg-[#574bd2]" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {loading ? <PropagateLoader color="#FFF" size={8} cssOverride={OverrideStyle} /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
