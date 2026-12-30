import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B2240",
          dark: "#061529",
          light: "#143560",
          soft: "#1E467A",
        },
        gold: {
          DEFAULT: "#C8A24A",
          dark: "#9B7828",
          light: "#E1C47A",
          pale: "#F5ECD4",
        },
        ivory: {
          DEFAULT: "#FAF8F4",
          warm: "#F2EDE3",
          line: "#E5DDD0",
        },
        sudan: {
          red: "#D21034",
          green: "#007229",
          black: "#111111",
        },
        seat: {
          available: "#15803D",
          reserved: "#B91C1C",
          selected: "#1D4ED8",
          blocked: "#6B7280",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        arabic: ["var(--font-arabic)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        institutional: "0 12px 32px -12px rgba(11, 34, 64, 0.16)",
        card: "0 4px 20px -4px rgba(11, 34, 64, 0.08)",
        ticket: "0 20px 50px -15px rgba(6, 21, 41, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
