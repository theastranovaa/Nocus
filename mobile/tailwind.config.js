/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Luxury Obsidian & Warm Champagne Gold "Liquid Glass" Design System
        bg: "#0A0A0C",
        surface: "#121216",
        card: "#16161C",
        "card-strong": "#1D1D24",
        primary: "#E5C17B",
        "primary-hover": "#F3D59B",
        "primary-soft": "#2A2418",
        "on-primary": "#0A0A0C",
        ink: "#FFFFFF",
        body: "#D6D6DC",
        "body-strong": "#F5F5F7",
        muted: "#9A9AA6",
        "muted-soft": "#6E6E7A",
        hairline: "#26262E",
        "hairline-soft": "#1A1A22",
        "status-overdue": "#F3D59B",
        "status-due-soon": "#E5C17B",
        "status-upcoming": "#D6D6DC",
        "status-complete": "#E5C17B",
      },
    },
  },
  plugins: [],
};
