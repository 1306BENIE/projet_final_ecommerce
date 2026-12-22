// Contrôles des formulaires côté navigateur : mêmes règles que le serveur
// (validators/authSchemas.js), pour signaler l'erreur sans attendre. Le
// serveur revérifie tout de toute façon.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

export const checkEmail = (email) => {
  if (!email.trim()) return "L'email est obligatoire";
  if (!EMAIL.test(email.trim())) return "Email invalide";
  return "";
};

export const checkName = (name) => {
  const length = name.trim().length;
  if (length < 2) return "Le nom doit contenir au moins 2 caractères";
  if (length > 60) return "Nom trop long";
  return "";
};

export const checkNewPassword = (password) => {
  if (password.length < PASSWORD_MIN) return `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères`;
  if (password.length > PASSWORD_MAX) return "Mot de passe trop long";
  return "";
};

export const checkConfirmation = (password, confirmation) =>
  password === confirmation ? "" : "Les deux mots de passe ne correspondent pas";

// { champ: message } → true s'il n'y a aucune erreur.
export const isValid = (errors) => Object.values(errors).every((message) => !message);
