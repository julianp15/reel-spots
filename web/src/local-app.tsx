import App from "@/App"
import { useLivePlaces, useTried } from "@/lib/places"

/** The map as it runs on your own Mac: places baked into the page (or polled from the watcher). */
export function LocalApp() {
  const places = useLivePlaces()
  const { tried, toggle } = useTried()
  return <App places={places} tried={tried} onToggle={toggle} />
}
