import fs from "node:fs"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// Builds everything (JS, CSS, fonts) into one self-contained dist/index.html.
// `npm run build` then copies it to ../map_template.html, which reelspots.py fills with your places.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile(),
    {
      name: "copy-to-map-template",
      apply: "build",
      closeBundle() {
        const out = path.resolve(import.meta.dirname, "dist/index.html")
        const html = fs.readFileSync(out, "utf8")
        if (!html.includes("/*__PLACES__*/[]")) throw new Error("The /*__PLACES__*/[] slot is missing from the build")
        fs.writeFileSync(path.resolve(import.meta.dirname, "../map_template.html"), html)
        console.log("Copied to ../map_template.html")
      },
    },
  ],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 2000 },
})
