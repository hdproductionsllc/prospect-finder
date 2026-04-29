import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cream: "#f5f2ec",
        paper: "#fbf9f4",
        ink: "#1a1a1a",
        muted: "#6b6963",
        rule: "#d9d4c8",
        oxblood: "#7a1d1d",
        amber: "#a87c3a",
        olive: "#4a5d2a",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        body: ["Geist", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
