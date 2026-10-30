/** @type {import('tailwindcss').Config} */
const { colors } = require('./src/core/colors');

module.exports = {
  content: [
    "./App.tsx",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  darkMode: 'class',
  theme: {
    extend: {
      colors,
      fontFamily: {
        sans: ["System", "sans-serif"],
      },
      spacing: {
        "safe-top": "env(safe-area-inset-top)",
        "safe-bottom": "env(safe-area-inset-bottom)",
      },
      // Radius scale: controls rounded-lg (8px), cards and dialogs rounded-xl (12px), pills rounded-full
      borderRadius: {
        "xl": "12px",
      },
    },
  },
  plugins: [],
};
