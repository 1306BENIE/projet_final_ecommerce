// Réinitialise le mot de passe d'un admin.
// Usage : node reset-admin-password.js <email> <nouveauMotDePasse>
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const Admin = require("./models/adminModel");

const [email, password] = process.argv.slice(2);

if (!email || !password) {
  console.log("Usage : node reset-admin-password.js <email> <nouveauMotDePasse>");
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const hash = await bcrypt.hash(password, 10);
    const result = await Admin.updateOne({ email }, { password: hash });
    if (result.matchedCount === 0) {
      console.log(`Aucun admin trouvé avec l'email ${email}`);
    } else {
      console.log(`Mot de passe mis à jour pour ${email}`);
    }
  } catch (error) {
    console.error("Erreur :", error.message);
  } finally {
    await mongoose.disconnect();
  }
})();
