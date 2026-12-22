import { FiCheck } from "react-icons/fi";
import { SHOP_STEPS } from "../../utils/orders";

// Avancement de la préparation par une boutique : Reçue → En préparation → Expédiée → Livrée.
const ShopProgress = ({ status }) => {
  const current = SHOP_STEPS.findIndex((step) => step.key === status);
  return (
    <ol aria-label="Suivi de la livraison" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {SHOP_STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li
            key={step.key}
            aria-current={i === current ? "step" : undefined}
            className={`flex items-center gap-1 ${done ? "font-semibold text-brand-dark" : "text-slate-400"}`}
          >
            {i > 0 && <span aria-hidden="true" className={`mr-1 h-px w-4 ${done ? "bg-brand" : "bg-slate-300"}`} />}
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                done ? "bg-brand text-white" : "border border-slate-300"
              }`}
            >
              {done && <FiCheck />}
            </span>
            {step.label}
          </li>
        );
      })}
    </ol>
  );
};

export default ShopProgress;
