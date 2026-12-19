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

module.exports = { loginSchema, sellerRegisterSchema };
