import type { Config } from "tailwindcss";

// Palette Ahmed El Jariri : le vert des flacons, l'or du logo, des fonds ivoire.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", md: "2rem", xl: "3rem" },
      screens: { "2xl": "1440px" },
    },
    extend: {
      colors: {
        // Vert des flacons (textes, boutons, pied de page)
        foret: {
          50: "#F1F5F0",
          100: "#DFE9DF",
          200: "#BED3C1",
          300: "#93B59A",
          400: "#5F8C6B",
          500: "#3A6B49",
          600: "#255539",
          700: "#18442B",
          800: "#0F3420",
          900: "#0A2415",
          950: "#05160C",
        },
        alerte: "#B3261E",
        // « or » = or du logo
        or: {
          50: "#FCF8EF",
          100: "#F7EDD6",
          200: "#EFDCAF",
          300: "#E3C480",
          400: "#D7AC5A",
          500: "#C4933A",
          600: "#A67A2E",
          700: "#866227",
          800: "#654A21",
          900: "#44321A",
        },
        ivoire: "#F7F5EF",
        champagne: "#ECE8DB",
        sable: "#DDD8C9",
        encre: "#0C2417",
        taupe: "#4D6155",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        luxe: "0.25em",
      },
      transitionTimingFunction: {
        luxe: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        "ken-burns": {
          "0%": { transform: "scale(1.08)" },
          "100%": { transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "ken-burns": "ken-burns 7s cubic-bezier(0.22, 1, 0.36, 1) both",
        shimmer: "shimmer 1.6s linear infinite",
        marquee: "marquee 40s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
