const bcrypt = require("bcrypt");

const SALT_ROUNDS = 10;

// Message unique pour email inconnu ET mauvais mot de passe : on ne révèle pas
// quels comptes existent.
const INVALID_CREDENTIALS = "Email ou mot de passe incorrect";

// Hash factice comparé quand l'email est inconnu, pour que la réponse prenne
// le même temps que pour un compte existant (évite de deviner les emails au chronomètre).
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", SALT_ROUNDS);

const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

// Compare toujours un hash, même pour un compte inexistant (user = null).
const checkPassword = (password, user) => bcrypt.compare(password, user ? user.password : DUMMY_HASH);

module.exports = { INVALID_CREDENTIALS, hashPassword, checkPassword };
