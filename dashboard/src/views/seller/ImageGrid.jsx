import React from "react";
import { IoIosImages } from "react-icons/io";
import { IoMdCloseCircle } from "react-icons/io";
import { PropagateLoader } from "react-spinners";
import { toast } from "sonner";
import { IMAGE_TYPES, imageFileError } from "../../utils/productRules";
import { OverrideStyle } from "../../utils/utils";

// Garde les fichiers acceptables (type, taille, place restante) et signale les autres.
const acceptFiles = (fileList, room) => {
  const valid = [];
  for (const file of Array.from(fileList)) {
    const error = imageFileError(file);
    if (error) toast.error(error);
    else valid.push(file);
  }
  if (valid.length > room) {
    toast.error(room > 0 ? `Vous pouvez encore ajouter ${room} image(s)` : "Nombre maximum d'images atteint");
  }
  return valid.slice(0, Math.max(room, 0));
};

// Grille d'images d'un produit : cliquer sur une image la remplace, la croix la retire.
// images : [{ key, url }] ; la première image est l'image principale du produit.
// busyKey : clé de l'image en cours de traitement ("add" pour un ajout).
const ImageGrid = ({ images, max, onAdd, onReplace, onRemove, busyKey = null, disabled = false, minImages = 0 }) => {
  const room = max - images.length;
  const locked = disabled || busyKey !== null;

  const pick = (e, handler) => {
    const files = acceptFiles(e.target.files, handler.room);
    e.target.value = ""; // permet de choisir à nouveau le même fichier
    if (files.length > 0) handler.run(files);
  };

  return (
    <div className="grid lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-3 sm:gap-4 w-full text-[#d0d2d6] mb-4">
      {images.map((image, index) => {
        const inputId = `replace-image-${image.key}`;
        const busy = busyKey === image.key;
        return (
          <div key={image.key} className="h-[180px] relative">
            <label htmlFor={inputId} className={locked ? "cursor-wait" : "cursor-pointer"} title="Remplacer l'image">
              <img
                className={`w-full h-full object-cover rounded-sm ${busy ? "opacity-40" : ""}`}
                src={image.url}
                alt={index === 0 ? "Visuel principal du produit" : `Visuel ${index + 1} du produit`}
              />
            </label>
            <input
              id={inputId}
              className="hidden"
              type="file"
              accept={IMAGE_TYPES.join(",")}
              disabled={locked}
              onChange={(e) => pick(e, { room: 1, run: ([file]) => onReplace(image.key, file) })}
            />
            {index === 0 && (
              <span className="absolute bottom-1 left-1 bg-slate-800/80 text-white text-xs px-2 py-1 rounded">
                Principale
              </span>
            )}
            {busy && (
              <span className="absolute inset-0 flex items-center justify-center">
                <PropagateLoader color="#fff" size={10} cssOverride={OverrideStyle} />
              </span>
            )}
            {images.length > minImages && (
              <button
                type="button"
                onClick={() => onRemove(image.key)}
                disabled={locked}
                aria-label={`Retirer l'image ${index + 1}`}
                className="p-2 z-10 bg-slate-700 hover:shadow-lg hover:shadow-slate-400/50 text-white absolute top-1 right-1 rounded-full disabled:opacity-50"
              >
                <IoMdCloseCircle />
              </button>
            )}
          </div>
        );
      })}

      {room > 0 && (
        <>
          <label
            htmlFor="add-images"
            className={`flex justify-center items-center flex-col h-[180px] border border-dashed hover:border-red-500 w-full ${
              locked ? "cursor-wait opacity-60" : "cursor-pointer"
            }`}
          >
            {busyKey === "add" ? (
              <PropagateLoader color="#fff" size={10} cssOverride={OverrideStyle} />
            ) : (
              <>
                <span>
                  <IoIosImages />
                </span>
                <span>Ajouter des images</span>
                <span className="text-xs mt-1">
                  {images.length} / {max} — JPEG, PNG, WebP, GIF, 5 Mo max
                </span>
              </>
            )}
          </label>
          <input
            id="add-images"
            className="hidden"
            multiple
            type="file"
            accept={IMAGE_TYPES.join(",")}
            disabled={locked}
            onChange={(e) => pick(e, { room, run: onAdd })}
          />
        </>
      )}
    </div>
  );
};

export default ImageGrid;
