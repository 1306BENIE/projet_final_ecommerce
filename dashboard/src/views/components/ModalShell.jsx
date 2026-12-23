import React, { useEffect, useId, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Fenêtre modale accessible pour les formulaires à plusieurs champs :
// - focus sur le premier élément actif à l'ouverture, rendu à l'élément d'origine à la fermeture ;
// - Tab reste dans la fenêtre ; Échap ou clic à côté pour fermer (sauf pendant un envoi).
const ModalShell = ({ open, title, description, loading = false, onClose, children, maxWidth = "max-w-[560px]" }) => {
  const id = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    panelRef.current?.querySelector(FOCUSABLE)?.focus();
    return () => opener?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-start sm:items-center justify-center bg-black/50 px-4 py-6 overflow-y-auto"
      onClick={() => !loading && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-description` : undefined}
        className={`w-full ${maxWidth} rounded-md bg-white p-6 text-[#1f2937] shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={`${id}-title`} className="mb-2 text-lg font-bold">
          {title}
        </h2>
        {description && (
          <p id={`${id}-description`} className="mb-4 text-sm text-[#4b5563]">
            {description}
          </p>
        )}
        {children}
      </div>
    </div>
  );
};

export default ModalShell;
