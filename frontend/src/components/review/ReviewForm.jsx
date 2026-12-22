import { useId, useRef, useState } from "react";
import StarInput from "./StarInput";
import FormAlert from "../auth/FormAlert";
import SubmitButton from "../ui/SubmitButton";

// Mêmes règles que le serveur (validators/reviewSchemas.js).
export const COMMENT_MIN = 10;
export const COMMENT_MAX = 1000;

const check = ({ rating, comment }) => {
  const length = comment.trim().length;
  return {
    rating: rating >= 1 && rating <= 5 ? "" : "Choisissez une note de 1 à 5 étoiles",
    comment:
      length < COMMENT_MIN
        ? `Le commentaire doit contenir au moins ${COMMENT_MIN} caractères`
        : length > COMMENT_MAX
          ? `Le commentaire : ${COMMENT_MAX} caractères maximum`
          : "",
  };
};

// Formulaire d'avis (création ou modification). onSubmit(values) → Promise
// qui rejette avec { error } en cas de refus du serveur.
const ReviewForm = ({ initial, onSubmit, onCancel, submitting }) => {
  const id = useId();
  const formRef = useRef(null);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const length = comment.trim().length;

  const submit = async (event) => {
    event.preventDefault();
    const found = check({ rating, comment });
    setErrors(found);
    setServerError("");
    if (found.rating || found.comment) {
      // Le curseur va au premier champ à corriger.
      const target = found.rating
        ? formRef.current.querySelector('input[name="rating"]:checked, input[name="rating"]')
        : formRef.current.elements.namedItem("comment");
      target?.focus();
      return;
    }
    try {
      await onSubmit({ rating, comment: comment.trim() });
    } catch (error) {
      if (!error?.sessionExpired) setServerError(error?.error || "Envoi impossible, veuillez réessayer");
    }
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormAlert message={serverError} />
      <StarInput
        value={rating}
        onChange={(value) => {
          setRating(value);
          setErrors((current) => ({ ...current, rating: "" }));
        }}
        error={errors.rating}
      />
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-comment`} className="font-semibold text-slate-700">
          Votre commentaire
        </label>
        <textarea
          id={`${id}-comment`}
          name="comment"
          rows={4}
          value={comment}
          maxLength={COMMENT_MAX + 50}
          onChange={(event) => {
            setComment(event.target.value);
            setErrors((current) => ({ ...current, comment: "" }));
          }}
          aria-invalid={errors.comment ? true : undefined}
          aria-describedby={`${id}-count${errors.comment ? ` ${id}-error` : ""}`}
          placeholder="Qu'avez-vous pensé de ce produit ?"
          className={`rounded-md border px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ${
            errors.comment ? "border-red-500" : "border-slate-300"
          }`}
        />
        <p id={`${id}-count`} className={`text-right text-sm ${length > COMMENT_MAX ? "text-red-600" : "text-slate-500"}`}>
          {length} / {COMMENT_MAX} caractères (minimum {COMMENT_MIN})
        </p>
        {errors.comment && (
          <p id={`${id}-error`} className="text-sm text-red-600">
            {errors.comment}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <SubmitButton submitting={submitting} busyLabel="Envoi…">
          {initial ? "Enregistrer les modifications" : "Publier mon avis"}
        </SubmitButton>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-100"
          >
            Annuler
          </button>
        )}
      </div>
    </form>
  );
};

export default ReviewForm;
