import { FiMinus, FiPlus } from "react-icons/fi";

// Choix d'une quantité entre 1 et max avec deux boutons. `label` nomme le
// produit pour les lecteurs d'écran (« Diminuer la quantité de … »).
const QuantityStepper = ({ value, max, onChange, disabled = false, label }) => {
  const button = "flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="inline-flex items-center rounded-md border border-slate-300 bg-slate-50">
      <button
        type="button"
        className={button}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label={`Diminuer la quantité de ${label}`}
      >
        <FiMinus aria-hidden="true" />
      </button>
      <span className="min-w-[2.5rem] text-center font-semibold text-slate-800" aria-live="polite">
        <span className="sr-only">Quantité : </span>
        {value}
      </span>
      <button
        type="button"
        className={button}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={`Augmenter la quantité de ${label}`}
      >
        <FiPlus aria-hidden="true" />
      </button>
    </div>
  );
};

export default QuantityStepper;
