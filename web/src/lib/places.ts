import { useCallback, useEffect, useRef, useState } from "react"
import type { Place } from "@/types"
import { SAMPLE_PLACES } from "@/lib/sample"

/** Places baked into the page by reelspots.py (sample data while developing). */
export function loadPlaces(): Place[] {
  const baked = window.__PLACES__ ?? []
  if (!baked.length && import.meta.env.DEV) return SAMPLE_PLACES
  return baked
}

/**
 * The places, kept up to date. When the page is served by the watcher (http://localhost:8737) it
 * re-reads places.json every few seconds and calls onNew for spots that weren't there before, so
 * new pins appear without a refresh. Opened as a file, it just shows the places baked in.
 */
export function useLivePlaces(onNew?: (added: Place[]) => void, everyMs = 5000): Place[] {
  const [places, setPlaces] = useState<Place[]>(loadPlaces)
  const onNewRef = useRef(onNew)
  onNewRef.current = onNew
  useEffect(() => {
    if (import.meta.env.DEV || !location.protocol.startsWith("http")) return
    let last = JSON.stringify(loadPlaces())
    let known = new Set(loadPlaces().map((p) => p.id))
    let stopped = false
    const tick = async () => {
      try {
        const r = await fetch("places.json", { cache: "no-store" })
        if (!r.ok) return
        const text = await r.text()
        if (stopped || text === last) return
        last = text
        const next = JSON.parse(text) as Place[]
        const added = next.filter((p) => !known.has(p.id))
        known = new Set(next.map((p) => p.id))
        setPlaces(next)
        if (added.length) onNewRef.current?.(added)
      } catch {
        /* watcher restarting or offline: try again next tick */
      }
    }
    const id = setInterval(tick, everyMs)
    const onVisible = () => document.visibilityState === "visible" && tick()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      stopped = true
      clearInterval(id)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [everyMs])
  return places
}

const EMOJI: [RegExp, string][] = [
  [/burger/, "🍔"], [/pizz/, "🍕"], [/ramen|noodle|pho|udon|soba/, "🍜"],
  [/sushi|omakase|japanese|izakaya/, "🍣"], [/taco|mexican|tex-?mex|burrito|taqueria/, "🌮"],
  [/coffee|caf[eé]|espresso|latte/, "☕"], [/bak|pastr|croissant|bread|donut|doughnut/, "🥐"],
  [/cocktail|\bbar\b|wine|beer|brew|pub|speakeasy/, "🍸"],
  [/ice cream|gelato|dessert|sweet|cake|cookie|choc/, "🍦"], [/bbq|barbecue|smokehouse|brisket|steak/, "🥩"],
  [/chicken|wings/, "🍗"], [/dumpling|dim sum|chinese|szechuan|sichuan|cantonese/, "🥟"],
  [/thai|curry|indian|nepal/, "🍛"], [/korean|kbbq/, "🍲"], [/sandwich|deli|bagel/, "🥪"],
  [/seafood|oyster|fish|lobster|crab/, "🦪"], [/brunch|breakfast|pancake|waffle|diner/, "🥞"],
  [/italian|pasta|trattoria/, "🍝"], [/salad|vegan|vegetarian|healthy|bowl/, "🥗"],
  [/mediterranean|greek|falafel|middle eastern|lebanese|shawarma/, "🥙"], [/\btea\b|boba/, "🧋"],
  [/party|\bdj\b|club|event|music|beats/, "🎧"],
]

/** A food emoji that matches the place's cuisine. */
export function emojiFor(p: Place): string {
  const t = [p.cuisine, p.name, p.what_to_order].join(" ").toLowerCase()
  for (const [re, e] of EMOJI) if (re.test(t)) return e
  return "🍽️"
}

export const shortCity = (c?: string) => (c ?? "").split(",")[0].trim()

export function mapsQuery(p: Place) {
  return p.address ? `${p.name} ${p.address} ${p.city}` : `${p.name} ${p.city}`
}

/** Places ticked as "tried", remembered in this browser. */
export function useTried() {
  const KEY = "reelspots-tried"
  const [tried, setTried] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}")
    } catch {
      return {}
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(tried))
    } catch {
      /* private mode */
    }
  }, [tried])
  const toggle = useCallback((id: string) => {
    let nowTried = false
    setTried((t) => {
      const next = { ...t }
      if (next[id]) delete next[id]
      else {
        next[id] = new Date().toISOString()
        nowTried = true
      }
      return next
    })
    return nowTried
  }, [])
  return { tried, toggle }
}

/** Follows the Mac's light/dark setting. */
export function useDarkMode() {
  const q = "(prefers-color-scheme: dark)"
  const [dark, setDark] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setDark(m.matches)
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  return dark
}

export function useIsPhone() {
  const q = "(max-width: 760px)"
  const [phone, setPhone] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setPhone(m.matches)
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [])
  return phone
}
