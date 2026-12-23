import React, { useId } from "react";
import { todayIn } from "../../utils/analytics";
import { BANNER_LIMITS } from "../../utils/bannerStatus";

const fieldClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 focus:border-[#6a5fdf] focus:outline-none focus:ring-2 focus:ring-[#6a5fdf]/30";

export const EMPTY_SCHEDULE = { position: String(BANNER_LIMITS.POSITION_DEFAULT), startsOn: "", endsOn: "" };

// Valeurs du formulaire à partir d'une bannière existante.
export const scheduleOf = (banner) => ({
  position: String(banner?.position ?? BANNER_LIMITS.POSITION_DEFAULT),
  startsOn: banner?.startsOn || "",
  endsOn: banner?.endsOn || "",
});

// Vérifie l'ordre et les dates. Renvoie { error } ou { schedule } (format de l'API).
export const toSchedulePayload = ({ position, startsOn, endsOn }) => {
  const text = String(position).trim();
  if (!/^\d+$/.test(text) || Number(text) > BANNER_LIMITS.POSITION_MAX) {
    return { error: "L'ordre doit être un nombre entier entre 0 et 999" };
  }
  if (endsOn && endsOn < todayIn()) return { error: "La date de fin est déjà passée" };
  if (startsOn && endsOn && endsOn < startsOn) return { error: "La date de fin doit suivre la date de début" };
  return { schedule: { position: Number(text), startsOn: startsOn || null, endsOn: endsOn || null } };
};

// Ordre dans le carrousel et dates de diffusion (incluses, fuseau de la boutique).
const ScheduleFields = ({ value, onChange, disabled = false }) => {
  const id = useId();
  const today = todayIn();
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });

  return (
    <fieldset className="grid grid-cols-1 sm:grid-cols-3 gap-3" disabled={disabled}>
      <legend className="sr-only">Diffusion</legend>
      <div>
        <label htmlFor={`${id}-position`} className="mb-1 block text-sm font-semibold">
          Ordre
        </label>
        <input
          id={`${id}-position`}
          type="number"
          inputMode="numeric"
          min={0}
          max={BANNER_LIMITS.POSITION_MAX}
          step={1}
          value={value.position}
          onChange={set("position")}
          aria-describedby={`${id}-hint`}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-start`} className="mb-1 block text-sm font-semibold">
          Début
        </label>
        <input id={`${id}-start`} type="date" value={value.startsOn} onChange={set("startsOn")} className={fieldClass} />
      </div>
      <div>
        <label htmlFor={`${id}-end`} className="mb-1 block text-sm font-semibold">
          Fin (incluse)
        </label>
        <input
          id={`${id}-end`}
          type="date"
          min={value.startsOn && value.startsOn > today ? value.startsOn : today}
          value={value.endsOn}
          onChange={set("endsOn")}
          className={fieldClass}
        />
      </div>
      <p id={`${id}-hint`} className="sm:col-span-3 text-xs text-[#4b5563]">
        Les bannières s'affichent par ordre croissant (0 en premier). Dates facultatives : sans début, la diffusion
        commence tout de suite ; sans fin, elle continue jusqu'à ce que vous la retiriez.
      </p>
    </fieldset>
  );
};

export default ScheduleFields;
