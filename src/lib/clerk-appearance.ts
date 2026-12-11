export const clerkAppearance = {
  variables: {
    colorPrimary: "#1B2CC1",
    colorText: "#18181B",
    colorTextSecondary: "#71717A",
    colorBackground: "#FFFFFF",
    colorInputBackground: "#FFFFFF",
    colorInputText: "#18181B",
    borderRadius: "0.75rem",
    fontFamily: "var(--font-jakarta), ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none border-0",
    card: "w-full shadow-none border-0 p-0 bg-transparent",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
    formButtonPrimary:
      "h-11 rounded-xl bg-[#1B2CC1] hover:bg-[#16239E] text-sm font-bold shadow-[0_8px_20px_rgba(27,44,193,0.22)] transition-all",
    socialButtonsBlockButton:
      "h-11 rounded-xl border border-[#D7DCE6] bg-white hover:bg-[#F7F8FB] text-xs font-bold text-[#18181B]",
    formFieldInput:
      "h-11 rounded-xl border-[#D7DCE6] focus:border-[#1B2CC1] focus:ring-2 focus:ring-[#1B2CC1]/15",
    footer: "bg-transparent",
    footerActionLink: "font-bold text-[#1B2CC1] hover:text-[#142094]",
  },
};
