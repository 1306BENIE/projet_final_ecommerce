const { Schema, model } = require("mongoose");

// Client de la boutique. Collection distincte des vendeurs et des admins :
// une même personne peut être vendeuse et cliente avec le même email.
const customerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer"], default: "customer" },
    method: { type: String, required: true },
    // Version des sessions : copiée dans chaque jeton. L'augmenter (changement
    // de mot de passe) invalide tous les jetons émis avant, sur tous les appareils.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Customers = model("customers", customerSchema);
module.exports = Customers;
