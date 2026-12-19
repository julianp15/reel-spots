import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { LocalApp } from "./local-app.tsx"

const root = createRoot(document.getElementById("root")!)

// `vite build --mode cloud` makes the hosted, multi-user site; the normal build is the one-file
// map reelspots.py fills in on your Mac. The unused branch is dropped from each build.
if (import.meta.env.MODE === "cloud") {
  import("./cloud/root.tsx").then(
    ({ CloudRoot }) => {
      sessionStorage.removeItem("reelspots-reloaded")
      root.render(
        <StrictMode>
          <CloudRoot />
        </StrictMode>,
      )
    },
    // A page opened before an update can ask for a file the update replaced: reload once to get the new one.
    () => {
      if (!sessionStorage.getItem("reelspots-reloaded")) {
        sessionStorage.setItem("reelspots-reloaded", "1")
        location.reload()
      } else document.body.textContent = "Reel Spots couldn't load. Check your connection and refresh."
    },
  )
} else {
  root.render(
    <StrictMode>
      <LocalApp />
    </StrictMode>,
  )
}
