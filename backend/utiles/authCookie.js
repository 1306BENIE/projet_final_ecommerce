const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// httpOnly : illisible par JavaScript (protège contre le vol par XSS).
// sameSite lax : non envoyé par les requêtes intersites (protège contre le CSRF).
// secure : HTTPS uniquement en production.
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

const setAuthCookie = (res, token) => {
  res.cookie("accessToken", token, { ...cookieOptions(), maxAge: SEVEN_DAYS });
};

const clearAuthCookie = (res) => {
  res.clearCookie("accessToken", cookieOptions());
};

module.exports = { setAuthCookie, clearAuthCookie };
