import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { MaximizeIcon, MinusIcon, PlusIcon, SearchXIcon, TrophyIcon, UtensilsCrossedIcon } from "lucide-react"
import { toast } from "sonner"
import { PlaceCard } from "@/components/place-card"
import { PlaceMap, type MapApi } from "@/components/place-map"
import { SidePanel } from "@/components/side-panel"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useDarkMode, useIsPhone } from "@/lib/places"
import type { Place, View } from "@/types"

const byNewest = (a: Place, b: Place) => (b.added ?? "").localeCompare(a.added ?? "")

function Empty({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">{icon}</div>
      <div className="font-medium">{title}</div>
      <p className="mt-1 max-w-64 text-sm text-muted-foreground">{children}</p>
    </div>
  )
}

export interface AppProps {
  places: Place[]
  /** Place id -> when it was ticked as tried. */
  tried: Record<string, string>
  onToggle: (id: string) => void
  /** Extra buttons for the top of the side panel (the cloud version puts the account menu here). */
  headerAction?: ReactNode
  /** What to show when there are no places at all. */
  emptyHint?: ReactNode
  /** Set when looking at someone else's list: ticking is off, and this explains why. */
  readOnly?: { title: string; description?: string }
}

export default function App({ places: PLACES, tried, onToggle: toggle, headerAction, emptyHint, readOnly }: AppProps) {
  const dark = useDarkMode()
  const isPhone = useIsPhone()
  const selectRef = useRef<(p: Place) => void>(() => {})

  // Pop up a toast when places appear that weren't there before (not on the first load).
  const known = useRef<Set<string> | null>(null)
  useEffect(() => {
    const ids = new Set(PLACES.map((p) => p.id))
    const before = known.current
    known.current = ids
    if (!before || !before.size) return
    const added = PLACES.filter((p) => !before.has(p.id))
    if (!added.length) return
    const first = added[0]
    toast.success(added.length === 1 ? `New spot: ${first.name}` : `${added.length} new spots`, {
      description: added.length === 1 ? first.city || "Just added from a reel" : added.map((p) => p.name).join(", "),
      action: first.lat != null ? { label: "Show", onClick: () => selectRef.current(first) } : undefined,
    })
  }, [PLACES])
  const [query, setQuery] = useState("")
  const [view, setView] = useState<View>("all")
  const [city, setCity] = useState("")
  const [activeId, setActiveId] = useState<string | null>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const mapApi = useRef<MapApi | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const cities = useMemo(() => {
    const n: Record<string, number> = {}
    PLACES.forEach((p) => p.city && (n[p.city] = (n[p.city] ?? 0) + 1))
    return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [PLACES])

  const shown = useMemo(() => {
    const t = query.trim().toLowerCase()
    return PLACES.filter(
      (p) =>
        (!city || p.city === city) &&
        (view === "all" || (view === "tried") === !!tried[p.id]) &&
        (!t || [p.name, p.cuisine, p.what_to_order, p.neighborhood, p.city, p.address, p.creator].join(" ").toLowerCase().includes(t)),
    ).sort(byNewest)
  }, [PLACES, query, city, view, tried])

  // Group by city when showing every city, so it reads like a travel list.
  const groups = useMemo(() => {
    if (city || new Set(shown.map((p) => p.city)).size < 2) return [["", shown]] as [string, Place[]][]
    const g = new Map<string, Place[]>()
    shown.forEach((p) => g.set(p.city || "Somewhere", [...(g.get(p.city || "Somewhere") ?? []), p]))
    return [...g.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [shown, city])

  const triedCount = PLACES.filter((p) => tried[p.id]).length

  const toggleTried = useCallback(
    (id: string) => {
      if (readOnly) {
        toast(readOnly.title, { description: readOnly.description })
        return
      }
      const p = PLACES.find((x) => x.id === id)
      const nowTried = !tried[id]
      toggle(id)
      if (p) nowTried ? toast.success(`${p.name} marked as tried`, { description: "Nice! One more off the list 🎉" }) : toast(`${p.name} moved back to “to try”`)
    },
    [PLACES, toggle, tried, readOnly],
  )

  const select = (p: Place) => {
    if (p.lat == null) {
      toast.warning("This one isn't on the map yet", { description: "Search it in Google or Apple Maps." })
      return
    }
    if (isPhone) setCollapsed(true)
    setActiveId(p.id)
    mapApi.current?.focus(p.id)
  }
  selectRef.current = select

  // Refit the map when the filters change (search waits until you stop typing).
  useEffect(() => {
    const t = setTimeout(() => mapApi.current?.fit(shown), query ? 350 : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, view, query])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== searchRef.current) {
        e.preventDefault()
        searchRef.current?.focus()
      }
      if (e.key === "Escape") searchRef.current?.blur()
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [])

  let i = 0
  return (
    <TooltipProvider delayDuration={300}>
      <div className={dark ? "map-dark" : ""}>
        <PlaceMap
          places={shown}
          tried={tried}
          activeId={activeId}
          hoverId={hoverId}
          isPhone={isPhone}
          apiRef={mapApi}
          onToggleTried={toggleTried}
          onActive={setActiveId}
          onHover={setHoverId}
        />
      </div>

      <div className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 z-[500] flex flex-col gap-2">
        {[
          { label: "Show all spots", icon: <MaximizeIcon />, on: () => mapApi.current?.fit(shown) },
          { label: "Zoom in", icon: <PlusIcon />, on: () => mapApi.current?.zoomIn() },
          { label: "Zoom out", icon: <MinusIcon />, on: () => mapApi.current?.zoomOut() },
        ].map((b) => (
          <Tooltip key={b.label}>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-lg" aria-label={b.label} onClick={b.on} className="size-10 rounded-xl bg-background/85 shadow-md backdrop-blur-xl">
                {b.icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">{b.label}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      <SidePanel
        ref={searchRef}
        total={PLACES.length}
        triedCount={triedCount}
        cities={cities}
        query={query}
        onQuery={setQuery}
        view={view}
        onView={setView}
        city={city}
        onCity={setCity}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        headerAction={headerAction}
      >
        {!PLACES.length ? (
          <Empty icon={<UtensilsCrossedIcon className="size-5" />} title="No spots yet">
            {emptyHint ?? "Share a food reel to your “Save to Reel Spots” shortcut and it'll show up here."}
          </Empty>
        ) : !shown.length ? (
          view === "todo" && !query ? (
            <Empty icon={<TrophyIcon className="size-5" />} title="All done!">You've tried everything here. Impressive.</Empty>
          ) : view === "tried" && !query ? (
            <Empty icon={<UtensilsCrossedIcon className="size-5" />} title="Nothing tried yet">Go eat something, then tick it off. 😋</Empty>
          ) : (
            <Empty icon={<SearchXIcon className="size-5" />} title="No matches">Try a different search or city.</Empty>
          )
        ) : (
          groups.map(([name, items]) => (
            <section key={name || "all"}>
              {name && <h2 className="px-3 pt-4 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{name}</h2>}
              {items.map((p) => (
                <PlaceCard
                  key={p.id}
                  place={p}
                  index={i++}
                  tried={!!tried[p.id]}
                  active={activeId === p.id || hoverId === p.id}
                  onSelect={() => select(p)}
                  onToggleTried={() => toggleTried(p.id)}
                  onHover={(on) => setHoverId(on ? p.id : null)}
                />
              ))}
            </section>
          ))
        )}
      </SidePanel>

      <Toaster position={isPhone ? "top-center" : "bottom-right"} richColors={false} />
    </TooltipProvider>
  )
}
