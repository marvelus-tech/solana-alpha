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
        tf: {
          bg: "var(--tf-bg)",
          surface: "var(--tf-surface)",
          border: "var(--tf-border)",
          text: "var(--tf-text)",
          muted: "var(--tf-muted)",
          accent: "var(--tf-accent)",
          "accent-dim": "var(--tf-accent-dim)",
          success: "var(--tf-success)",
          danger: "var(--tf-danger)",
        },
      },
    },
  },
  plugins: [],
};

export default config;