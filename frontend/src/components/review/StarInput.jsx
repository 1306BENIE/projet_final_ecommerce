import { useId, useState } from "react";
import { FaStar, FaRegStar } from "react-icons/fa";

const LABELS = ["", "Très mauvais", "Mauvais", "Correct", "Bon", "Excellent"];

// Choix d'une note de 1 à 5 : de vrais boutons radio (flèches du clavier,
// lecteurs d'écran), affichés sous forme d'étoiles. Le survol prévisualise.
const StarInput = ({ value, onChange, error, name = "rating" }) => {
  const id = useId();
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;

  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-1 font-semibold text-slate-700">Votre note</legend>
      <div className="flex items-center gap-3">
        <div className="flex text-3xl" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="cursor-pointer p-0.5" onMouseEnter={() => setHovered(star)}>
              <input
                type="radio"
                name={name}
                value={star}
                checked={value === star}
                onChange={() => onChange(star)}
                className="peer sr-only"
              />
              <span className="sr-only">
                {star} sur 5 : {LABELS[star]}
              </span>
              <span
                aria-hidden="true"
                className="block rounded text-amber-400 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"
              >
                {star <= shown ? <FaStar /> : <FaRegStar className="text-slate-300" />}
              </span>
            </label>
          ))}
        </div>
        <span aria-hidden="true" className="text-sm font-semibold text-slate-600">
          {LABELS[shown]}
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
};

export default StarInput;
