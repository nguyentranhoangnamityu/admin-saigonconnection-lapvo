import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(214 18% 88%)",
        muted: "hsl(210 20% 96%)",
        ink: "#b53235",
        "brand-red": "#b53235",
        "brand-maroon": "#8c1e20",
        "brand-gold": "#fcb900",
        "brand-sky": "#00a8e8",
        "brand-cream": "#fdfbf7",
      },
      fontFamily: {
        sans: ["'Be Vietnam Pro'", "sans-serif"],
        accent: ["'Dancing Script'", "cursive"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.05)",
      },
    },
  },
  plugins: [],
} satisfies Config;
