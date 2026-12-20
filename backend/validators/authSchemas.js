const { z } = require("zod");

const email = z
  .string({ error: "L'email est obligatoire" })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Email invalide" }));

const loginSchema = z.object({
  email,
  password: z
    .string({ error: "Le mot de passe est obligatoire" })
    .min(1, { error: "Le mot de passe est obligatoire" })
    .max(128, { error: "Mot de passe trop long" }),
});

const sellerRegisterSchema = z.object({
  name: z
    .string({ error: "Le nom est obligatoire" })
    .trim()
    .min(2, { error: "Le nom doit contenir au moins 2 caractères" })
    .max(60, { error: "Nom trop long" }),
  email,
  password: z
    .string({ error: "Le mot de passe est obligatoire" })
    .min(8, { error: "Le mot de passe doit contenir au moins 8 caractères" })
    .max(128, { error: "Mot de passe trop long" }),
});

// PUT /api/change-password — utilisateur connecté (admin ou vendeur).
// L'identité vient de la session : aucun email n'est accepté ici.
const changePasswordSchema = z
  .object({
    oldPassword: z
      .string({ error: "L'ancien mot de passe est obligatoire" })
      .min(1, { error: "L'ancien mot de passe est obligatoire" })
      .max(128, { error: "Mot de passe trop long" }),
    newPassword: z
      .string({ error: "Le nouveau mot de passe est obligatoire" })
      .min(8, { error: "Le nouveau mot de passe doit contenir au moins 8 caractères" })
      .max(128, { error: "Mot de passe trop long" }),
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    error: "Le nouveau mot de passe doit être différent de l'ancien",
    path: ["newPassword"],
  });

module.exports = { loginSchema, sellerRegisterSchema, changePasswordSchema };
