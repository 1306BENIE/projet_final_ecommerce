const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// Deux cookies distincts : le dashboard (admin, vendeur) et la boutique
// (client) appellent la même API, donc partagent ses cookies. Avec un seul nom,
// se connecter comme client déconnecterait le vendeur dans le même navigateur.
const STAFF_COOKIE = "accessToken";
const CUSTOMER_COOKIE = "customerToken";

// httpOnly : illisible par JavaScript (protège contre le vol par XSS).
// sameSite lax : non envoyé par les requêtes intersites (protège contre le CSRF).
// secure : HTTPS uniquement en production.
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

const setAuthCookie = (res, token, name = STAFF_COOKIE) => {
  res.cookie(name, token, { ...cookieOptions(), maxAge: SEVEN_DAYS });
};

const clearAuthCookie = (res, name = STAFF_COOKIE) => {
  res.clearCookie(name, cookieOptions());
};

const setCustomerCookie = (res, token) => setAuthCookie(res, token, CUSTOMER_COOKIE);
const clearCustomerCookie = (res) => clearAuthCookie(res, CUSTOMER_COOKIE);

module.exports = {
  setAuthCookie,
  clearAuthCookie,
  setCustomerCookie,
  clearCustomerCookie,
  STAFF_COOKIE,
  CUSTOMER_COOKIE,
};
