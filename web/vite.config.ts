import fs from "node:fs"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// Two builds from one app:
//   npm run build        -> one self-contained dist/index.html, copied to ../map_template.html,
//                           which reelspots.py fills with your places (the map on your own Mac).
//   npm run build:cloud  -> the hosted, multi-user site in dist-cloud/ (deployed to Vercel with api/).
const copyToTemplate: Plugin = {
  name: "copy-to-map-template",
  apply: "build",
  closeBundle() {
    const out = path.resolve(import.meta.dirname, "dist/index.html")
    const html = fs.readFileSync(out, "utf8")
    if (!html.includes("/*__PLACES__*/[]")) throw new Error("The /*__PLACES__*/[] slot is missing from the build")
    fs.writeFileSync(path.resolve(import.meta.dirname, "../map_template.html"), html)
    console.log("Copied to ../map_template.html")
  },
}

export default defineConfig(({ mode }) => {
  const cloud = mode === "cloud"
  return {
    plugins: [react(), tailwindcss(), ...(cloud ? [] : [viteSingleFile(), copyToTemplate])],
    // The Vercel Clerk integration names its public key NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.
    envPrefix: cloud ? ["VITE_", "NEXT_PUBLIC_CLERK_"] : ["VITE_"],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
    build: cloud
      ? { outDir: "dist-cloud", chunkSizeWarningLimit: 2000 }
      : { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 2000 },
  }
})
