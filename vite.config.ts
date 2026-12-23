import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// La base relativa permite publicar la página en cualquier ruta de un servidor.
export default defineConfig({ base: "./", plugins: [react()] });
