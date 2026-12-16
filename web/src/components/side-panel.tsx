import { forwardRef, type ReactNode } from "react"
import { SearchIcon } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { shortCity } from "@/lib/places"
import { cn } from "@/lib/utils"
import type { View } from "@/types"

interface Props {
  total: number
  triedCount: number
  cities: [string, number][]
  query: string
  onQuery: (q: string) => void
  view: View
  onView: (v: View) => void
  city: string
  onCity: (c: string) => void
  collapsed: boolean
  onToggleCollapsed: () => void
  headerAction?: ReactNode
  children: ReactNode
}

function Stat({ value, label, children, className }: { value: number; label: string; children?: ReactNode; className?: string }) {
  return (
    <div className="flex-1 rounded-xl border bg-card px-3 py-2.5">
      <div className={cn("font-heading text-xl leading-none font-semibold tracking-tight tabular-nums", className)}>{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
      {children}
    </div>
  )
}

export const SidePanel = forwardRef<HTMLInputElement, Props>(function SidePanel(
  { total, triedCount, cities, query, onQuery, view, onView, city, onCity, collapsed, onToggleCollapsed, headerAction, children },
  searchRef,
) {
  const left = total - triedCount
  return (
    <aside
      className={cn(
        "fixed z-[600] flex flex-col overflow-hidden border bg-background/85 shadow-2xl shadow-black/10 backdrop-blur-xl backdrop-saturate-150",
        "inset-x-0 bottom-0 h-[52dvh] rounded-t-3xl border-b-0 pb-[env(safe-area-inset-bottom)] transition-[height] duration-300 ease-out",
        "md:inset-auto md:top-4 md:bottom-4 md:left-4 md:h-auto md:w-[400px] md:rounded-2xl md:border-b",
        collapsed && "h-[152px] md:h-auto",
      )}
    >
      <button
        aria-label={collapsed ? "Show list" : "Hide list"}
        onClick={onToggleCollapsed}
        className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30 md:hidden"
      />
      <header className="space-y-4 px-4 pt-3 pb-3 md:px-5 md:pt-5">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-orange-400 via-orange-500 to-rose-600 text-xl shadow-lg shadow-orange-500/30">
            📍
          </div>
          <div>
            <h1 className="font-heading text-xl leading-tight font-semibold tracking-tight">Reel Spots</h1>
            <p className="text-xs text-muted-foreground">
              {total ? `${left} spot${left === 1 ? "" : "s"} left to try` : "Places you saved from reels"}
            </p>
          </div>
          {headerAction && <div className="ml-auto flex items-center gap-1">{headerAction}</div>}
        </div>
        <div className="hidden gap-2 md:flex">
          <Stat value={total} label="saved" />
          <Stat value={triedCount} label="tried" className="text-emerald-600 dark:text-emerald-400">
            <Progress value={total ? (100 * triedCount) / total : 0} className="mt-2 h-1 [&>div]:bg-emerald-500" />
          </Stat>
          <Stat value={cities.length} label={cities.length === 1 ? "city" : "cities"} />
        </div>
      </header>

      <div className="space-y-3 px-4 pb-3 md:px-5">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search spots, food, dishes…"
            className="h-10 rounded-xl bg-card pr-10 pl-9"
            autoComplete="off"
          />
          <Kbd className="absolute top-1/2 right-2.5 hidden -translate-y-1/2 md:inline-flex">/</Kbd>
        </div>
        <Tabs value={view} onValueChange={(v) => onView(v as View)}>
          <TabsList className="w-full">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="todo">To try</TabsTrigger>
            <TabsTrigger value="tried">Tried</TabsTrigger>
          </TabsList>
        </Tabs>
        {cities.length > 1 && (
          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-5 md:px-5">
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              spacing={1}
              value={city || "__all"}
              onValueChange={(v) => onCity(v === "__all" || !v ? "" : v)}
              className="w-max"
            >
              <ToggleGroupItem value="__all" className="rounded-full px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                All places
              </ToggleGroupItem>
              {cities.map(([c, n]) => (
                <ToggleGroupItem key={c} value={c} className="rounded-full px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                  {shortCity(c)}
                  <span className="text-xs opacity-50 tabular-nums">{n}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        )}
      </div>
      <Separator />
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-0.5 p-2 md:p-3">{children}</div>
      </ScrollArea>
    </aside>
  )
})
