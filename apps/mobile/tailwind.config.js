// NutFeat "Soft & Luxury" tokenları — packages/shared/src/tokens/colors.ts ile birebir aynı (testle doğrulanır).
/** @type {import('tailwindcss').Config} */
module.exports = {
  // Uygulama yalnızca açık temada çalışır; "class" modu NativeWind renk şemasının elle kilitlenmesine izin verir.
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: { canvas: "#FDFBF7", surface: "#FAF6F0", elevated: "#F4EDE2" },
        accent: { gold: "#C5A87C", "gold-dark": "#9C7A47" },
        text: { primary: "#2B241E", secondary: "#6B6056" },
        border: { soft: "#EAE0D2" },
        status: { success: "#7A9178", warning: "#C99A5B", danger: "#B86B63" },
        // Soft & Luxury genişletilmiş palet (yalnızca açık tema)
        ivory: "#F8F4ED",
        champagne: { DEFAULT: "#EFE8DC", gold: "#B89356" },
        offwhite: "#FFFDF9",
        hairline: "#E5DCCB",
      },
      fontFamily: {
        serif: ["PlayfairDisplay_400Regular"],
        "serif-semibold": ["PlayfairDisplay_600SemiBold"],
        sans: ["PlusJakartaSans_400Regular"],
        "sans-medium": ["PlusJakartaSans_500Medium"],
        "sans-semibold": ["PlusJakartaSans_600SemiBold"],
      },
    },
  },
  plugins: [],
};
