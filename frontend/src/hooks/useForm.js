import { useState } from "react";

// État d'un petit formulaire : valeurs, erreurs par champ, erreur du serveur
// et envoi en cours. Une erreur de champ disparaît dès qu'on modifie ce champ.
const useForm = (initialValues) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: "" }));
    },
  });

  // À appeler depuis onSubmit. validate(values) → { champ: message } ;
  // send(values) → Promise. Renvoie true si l'envoi a réussi.
  const submit = async (event, validate, send) => {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validate(values);
    setErrors(found);
    setServerError("");
    const firstInvalid = Object.keys(found).find((name) => found[name]);
    if (firstInvalid) {
      // Le curseur va au premier champ à corriger (clavier, lecteur d'écran).
      form.elements.namedItem(firstInvalid)?.focus();
      return false;
    }
    setSubmitting(true);
    try {
      await send(values);
      return true;
    } catch (error) {
      setServerError(error?.error || "Une erreur est survenue, veuillez réessayer");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, field, submit, submitting, serverError };
};

export default useForm;
