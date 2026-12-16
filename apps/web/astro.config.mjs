import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://roadready.dheynorlanda.me",
  integrations: [react()],
  build: { assets: "assets" },
  vite: { plugins: [tailwindcss()] },
});
