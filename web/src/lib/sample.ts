import type { Place } from "@/types"

/** Made-up places so `npm run dev` has something to show. Never shipped with real data. */
export const SAMPLE_PLACES: Place[] = [
  {
    id: "sample-ramen", name: "Sample Ramen Bar", city: "Minneapolis, MN", neighborhood: "North Loop",
    address: "100 Example Ave", cuisine: "Ramen", price: "$$", what_to_order: "Tonkotsu, chili oil wontons",
    confidence: "high", lat: 44.988, lon: -93.276, approx: false, sources: ["https://www.instagram.com/"],
    added: "2026-12-01T12:00:00",
  },
  {
    id: "sample-tacos", name: "Example Taqueria", city: "Minneapolis, MN", neighborhood: "Eat Street",
    cuisine: "Tacos", price: "$", what_to_order: "Al pastor", confidence: "medium", lat: 44.957, lon: -93.278,
    approx: false, sources: ["https://www.instagram.com/"], added: "2026-12-02T12:00:00",
    evidence: "Sample note: how the location was confirmed.",
  },
  {
    id: "sample-coffee", name: "Demo Coffee Co.", city: "Chicago, IL", cuisine: "Coffee", lat: 41.881,
    lon: -87.623, approx: true, confidence: "low", sources: ["https://www.instagram.com/"], added: "2026-12-03T12:00:00",
  },
]
