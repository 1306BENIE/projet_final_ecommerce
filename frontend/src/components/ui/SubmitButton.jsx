// Bouton d'envoi d'un formulaire, désactivé pendant l'envoi.
const SubmitButton = ({ submitting, children, busyLabel = "Envoi…", className = "" }) => (
  <button
    type="submit"
    disabled={submitting}
    aria-disabled={submitting}
    className={`rounded-md bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-70 ${className}`}
  >
    {submitting ? busyLabel : children}
  </button>
);

export default SubmitButton;
