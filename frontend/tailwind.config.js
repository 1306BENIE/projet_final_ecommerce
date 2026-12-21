/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Vert de la charte de la boutique (repris du projet de référence).
        brand: { DEFAULT: "#059473", dark: "#047a5f", light: "#dbf3ed" },
      },
    },
  },
  plugins: [],
};
