/** One saved spot, as written by reelspots.py into data/places.json. */
export interface Place {
  id: string
  name: string
  city: string
  neighborhood?: string
  address?: string
  cuisine?: string
  price?: string
  what_to_order?: string
  confidence?: "high" | "medium" | "low"
  evidence?: string
  creator?: string
  lat: number | null
  lon: number | null
  approx?: boolean
  sources?: string[]
  added?: string
}

export type View = "all" | "todo" | "tried"

declare global {
  interface Window {
    __PLACES__?: Place[]
  }
}
