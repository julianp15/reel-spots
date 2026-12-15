import { CheckIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { emojiFor, shortCity } from "@/lib/places"
import { cn } from "@/lib/utils"
import type { Place } from "@/types"

interface Props {
  place: Place
  tried: boolean
  active: boolean
  index: number
  onSelect: () => void
  onToggleTried: () => void
  onHover: (on: boolean) => void
}

export function PlaceCard({ place: p, tried, active, index, onSelect, onToggleTried, onHover }: Props) {
  const meta = [p.cuisine, p.price, p.neighborhood, shortCity(p.city)].filter(Boolean).join(" · ")
  const reels = p.sources?.length ?? 0
  return (
    <div
      role="button"
      tabIndex={0}
      data-id={p.id}
      onClick={onSelect}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect())}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      style={{ animationDelay: `${Math.min(index * 35, 350)}ms` }}
      className={cn(
        "group/card relative flex animate-in cursor-pointer gap-3 rounded-xl border border-transparent p-3 outline-none fade-in-0 slide-in-from-bottom-1 fill-mode-both",
        "transition-colors hover:border-border hover:bg-card hover:shadow-xs focus-visible:ring-[3px] focus-visible:ring-ring/50",
        active && "border-border bg-card shadow-xs",
      )}
    >
      <div
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-xl text-2xl transition-transform group-hover/card:scale-105",
          tried ? "bg-emerald-500/12" : "bg-orange-500/12",
        )}
      >
        {emojiFor(p)}
      </div>
      <div className="min-w-0 flex-1">
        <div className={cn("line-clamp-2 leading-snug font-semibold tracking-tight", tried && "text-muted-foreground")}>{p.name}</div>
        {meta && <div className="truncate text-xs text-muted-foreground">{meta}</div>}
        {p.what_to_order && (
          <div className="mt-1.5 line-clamp-2 text-xs">
            <span className="font-medium text-orange-700 dark:text-orange-300">Order: </span>
            {p.what_to_order}
          </div>
        )}
        {(p.lat == null || p.approx || p.confidence === "low" || reels > 1 || tried) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {p.lat == null ? (
              <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300">Not on map</Badge>
            ) : p.approx ? (
              <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300">Approx. pin</Badge>
            ) : null}
            {p.confidence === "low" && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300">Unsure</Badge>
            )}
            {reels > 1 && <Badge variant="secondary">{reels} reels</Badge>}
            {tried && <Badge className="bg-emerald-600 text-white">Tried</Badge>}
          </div>
        )}
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label={tried ? "Mark as not tried" : "Mark as tried"}
            aria-pressed={tried}
            onClick={(e) => {
              e.stopPropagation()
              onToggleTried()
            }}
            className={cn(
              "self-center rounded-full text-transparent transition-all hover:text-emerald-600 active:scale-90",
              tried && "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600/85 hover:text-white dark:border-emerald-500 dark:bg-emerald-600",
            )}
          >
            <CheckIcon className="size-4" strokeWidth={3} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left">{tried ? "Mark as not tried" : "Mark as tried"}</TooltipContent>
      </Tooltip>
    </div>
  )
}
