import React, { useEffect, useId, useState } from "react";
import { IMAGE_TYPES, imageFileError } from "../../utils/productRules";
import { BANNER_SIZE } from "../../utils/bannerStatus";

// Choix de l'image d'une bannière, avec aperçu au format du carrousel (8:3).
// currentUrl : image déjà enregistrée (modification) ; file / onChange : nouvelle image.
// tone : "dark" sur fond violet du dashboard, "light" dans une fenêtre blanche.
const BannerImageField = ({ currentUrl, file, onChange, disabled = false, required = false, tone = "dark", error = "" }) => {
  const id = useId();
  const [preview, setPreview] = useState("");
  const [fileError, setFileError] = useState("");

  // Aperçu local de l'image choisie, libéré quand elle change.
  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const chosen = e.target.files?.[0];
    e.target.value = ""; // permet de reprendre le même fichier après une erreur
    if (!chosen) return;
    const problem = imageFileError(chosen);
    setFileError(problem || "");
    if (!problem) onChange(chosen);
  };

  const shown = preview || currentUrl;
  const message = fileError || error;
  const dark = tone === "dark";

  return (
    <div>
      <span className="block text-sm font-semibold mb-1">Image{required ? " (obligatoire)" : ""}</span>
      <label
        htmlFor={id}
        className={`relative block w-full aspect-[8/3] overflow-hidden rounded-md border-2 border-dashed ${
          dark ? "border-slate-300/70 bg-[#5b51c9]" : "border-slate-300 bg-slate-100"
        } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-indigo-300"}`}
      >
        {shown ? (
          <img src={shown} alt="Aperçu de la bannière" className="h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center text-sm text-center px-4">
            <span className="font-semibold">Choisir une image</span>
            <span>
              {BANNER_SIZE.width} × {BANNER_SIZE.height} px conseillé
            </span>
          </span>
        )}
        {shown && (
          <span className="absolute bottom-2 right-2 rounded bg-slate-900/80 px-2 py-1 text-xs text-white">
            Changer l'image
          </span>
        )}
        <input
          id={id}
          type="file"
          className="sr-only"
          accept={IMAGE_TYPES.join(",")}
          disabled={disabled}
          onChange={pick}
          aria-describedby={`${id}-hint${message ? ` ${id}-error` : ""}`}
          aria-invalid={Boolean(message)}
        />
      </label>
      <p id={`${id}-hint`} className={`mt-1 text-xs ${dark ? "text-[#d0d2d6]" : "text-[#4b5563]"}`}>
        JPEG, PNG, WebP ou GIF, 5 Mo maximum. L'image est recadrée au format {BANNER_SIZE.width} × {BANNER_SIZE.height}{" "}
        (8:3) : gardez le sujet au centre et évitez le texte près des bords.
      </p>
      {message && (
        <p id={`${id}-error`} role="alert" className={`mt-1 text-sm font-semibold ${dark ? "text-yellow-200" : "text-red-700"}`}>
          {message}
        </p>
      )}
    </div>
  );
};

export default BannerImageField;
