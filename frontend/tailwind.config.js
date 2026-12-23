/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Vert de la charte de la boutique (repris du projet de référence).
        brand: { DEFAULT: "#047a5f", dark: "#03644d", light: "#dbf3ed" },
      },
    },
  },
  plugins: [],
};
