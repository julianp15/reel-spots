import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { LocalApp } from "./local-app.tsx"

const root = createRoot(document.getElementById("root")!)

// `vite build --mode cloud` makes the hosted, multi-user site; the normal build is the one-file
// map reelspots.py fills in on your Mac. The unused branch is dropped from each build.
if (import.meta.env.MODE === "cloud") {
  import("./cloud/root.tsx").then(({ CloudRoot }) =>
    root.render(
      <StrictMode>
        <CloudRoot />
      </StrictMode>,
    ),
  )
} else {
  root.render(
    <StrictMode>
      <LocalApp />
    </StrictMode>,
  )
}
