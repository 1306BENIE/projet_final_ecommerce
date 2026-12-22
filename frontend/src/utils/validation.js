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

// Adresse de livraison : mêmes règles que validators/orderSchemas.js.
const PHONE = /^\+?[0-9 ().-]{8,20}$/;
const lengthCheck = (label, value, min, max) => {
  const length = value.trim().length;
  if (length === 0) return `${label} est obligatoire`;
  if (length < min) return `${label} : au moins ${min} caractères`;
  if (length > max) return `${label} : ${max} caractères maximum`;
  return "";
};

export const checkShippingAddress = ({ fullName, phone, address, city, region }) => ({
  fullName: lengthCheck("Le nom complet", fullName, 2, 80),
  phone: !phone.trim() ? "Le téléphone est obligatoire" : PHONE.test(phone.trim()) ? "" : "Numéro de téléphone invalide",
  address: lengthCheck("L'adresse", address, 5, 200),
  city: lengthCheck("La ville", city, 1, 60),
  region: lengthCheck("La région", region, 1, 60),
});
