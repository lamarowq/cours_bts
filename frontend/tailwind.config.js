/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        ink: { DEFAULT: "#141A26", soft: "#5A6478", faint: "#8B94A7" },
        paper: { DEFAULT: "#F5F6F9", card: "#FFFFFF" },
        night: { DEFAULT: "#0E131D", card: "#161D2C", line: "#222B3D" },
        accent: { DEFAULT: "#2D5BFF", soft: "#E7EDFF", dark: "#1E3FBF" },
        signal: { DEFAULT: "#D9A02B", soft: "#FBF3DF" },
      },
      boxShadow: {
        card: "0 1px 2px rgba(20,26,38,.06), 0 4px 14px rgba(20,26,38,.05)",
      },
    },
  },
  plugins: [],
};
