/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
        },
        secondary: "var(--color-secondary)",
        background: "var(--color-bg-main)",
        card: "var(--color-bg-card)",
        textMain: "var(--color-text-main)",
        textMuted: "var(--color-text-muted)",
        borderGlobal: "var(--color-border)",
      },
    },
  },
  plugins: [],
};
