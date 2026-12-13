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
        // Midnight Indigo Dark Theme (matching src/index.css)
        bg: "#080714",
        surface: "#0E0C22",
        card: "#13112A",
        "card-strong": "#1F1B3E",
        primary: "#4F46E5",
        "primary-hover": "#4338CA",
        "primary-soft": "#1B1748",
        ink: "#FFFFFF",
        body: "#9693B8",
        "body-strong": "#E5E2F5",
        muted: "#A3A1C9",
        "muted-soft": "#8481A8",
        hairline: "#1C1938",
        "hairline-soft": "#131129",
        "status-overdue": "#F87171",
        "status-due-soon": "#FBBF24",
        "status-upcoming": "#60A5FA",
        "status-complete": "#34D399",
      },
    },
  },
  plugins: [],
};
