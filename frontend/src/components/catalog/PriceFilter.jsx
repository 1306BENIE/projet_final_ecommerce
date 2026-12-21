import { useEffect, useRef, useState } from "react";
import { Range, getTrackBackground } from "react-range";
import { formatMoney, MINOR_FACTOR } from "../../utils/money";

// Délai avant d'appliquer le filtre : au clavier, 10 appuis sur une flèche
// donnent UNE requête (et une seule entrée dans l'historique), pas dix.
const COMMIT_DELAY = 400;

// Curseur de prix (prix payé, en unités mineures). Les bornes viennent du
// serveur. Hors manipulation, il affiche les valeurs de l'URL (minPrice,
// maxPrice) : « Effacer les filtres » ou le bouton « retour » le remettent à
// jour. Pendant la manipulation, il affiche un brouillon local.
const PriceFilter = ({ range, minPrice, maxPrice, onCommit }) => {
  // Bornes arrondies à l'unité (1 €, 1 F) : le pas du curseur.
  const low = Math.floor(range.min / MINOR_FACTOR) * MINOR_FACTOR;
  const high = Math.ceil(range.max / MINOR_FACTOR) * MINOR_FACTOR;
  const clamp = (value) => Math.min(Math.max(value, low), high);

  const [draft, setDraft] = useState(null);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (high - low < MINOR_FACTOR) {
    return (
      <p className="text-sm text-slate-500">
        {range.max > 0 ? `Tous les produits sont à ${formatMoney(range.max)}.` : "Aucun prix à filtrer."}
      </p>
    );
  }

  const values = draft ?? [clamp(minPrice ?? low), clamp(maxPrice ?? high)];

  const scheduleCommit = ([min, max]) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      // Curseur ramené à une extrémité : pas de filtre de ce côté.
      onCommit(min > low ? min : undefined, max < high ? max : undefined);
      setDraft(null);
    }, COMMIT_DELAY);
  };

  return (
    <div className="px-2">
      <Range
        step={MINOR_FACTOR}
        min={low}
        max={high}
        values={values}
        onChange={setDraft}
        onFinalChange={scheduleCommit}
        renderTrack={({ props, children }) => (
          <div
            {...props}
            className="my-4 h-1.5 w-full rounded-full"
            style={{
              ...props.style,
              background: getTrackBackground({ values, colors: ["#e2e8f0", "#059473", "#e2e8f0"], min: low, max: high }),
            }}
          >
            {children}
          </div>
        )}
        renderThumb={({ props, index }) => {
          const { key, ...thumbProps } = props;
          return (
            <div
              key={key}
              {...thumbProps}
              aria-label={index === 0 ? "Prix minimum" : "Prix maximum"}
              aria-valuetext={formatMoney(values[index])}
              className="h-4 w-4 rounded-full bg-brand shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
            />
          );
        }}
      />
      <p className="font-semibold text-slate-700" aria-hidden="true">
        {formatMoney(values[0])} – {formatMoney(values[1])}
      </p>
    </div>
  );
};

export default PriceFilter;
