/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O site fica em https://<usuario>.github.io/radar-de-vagas/
export default defineConfig({
  base: "/radar-de-vagas/",
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
  },
});
