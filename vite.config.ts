import { defineConfig } from "vite";

/** The one file for a page without a build: `miralume` as a global. The
 * modules in dist/ are made by tsc before this. */
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: "src/script.ts",
      name: "miralume",
      formats: ["iife"],
      fileName: () => "miralume.min.js",
    },
  },
});
