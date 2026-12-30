import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// The manual, on GitHub Pages. It runs the library's source, not a
// published version, so that the two never differ.
export default defineConfig({
  base: "/miralume/",
  resolve: {
    alias: [
      { find: "miralume/styles.css", replacement: at("../styles.css") },
      { find: "miralume/elements", replacement: at("../src/elements.ts") },
      { find: "miralume/react", replacement: at("../src/react/index.ts") },
      { find: /^miralume$/, replacement: at("../src/index.ts") },
    ],
  },
  build: { outDir: "../site-dist", emptyOutDir: true },
});
