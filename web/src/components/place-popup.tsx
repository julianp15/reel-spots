import { BookmarkPlusIcon, CheckIcon, MapPinIcon, PlayIcon, SearchCheckIcon, TriangleAlertIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { emojiFor, mapsQuery, shortCity } from "@/lib/places"
import { cn } from "@/lib/utils"
import type { Place } from "@/types"

export function PlacePopup({ place: p, tried, onToggleTried, compact }: { place: Place; tried: boolean; onToggleTried: () => void; compact?: boolean }) {
  const q = encodeURIComponent(mapsQuery(p))
  const city = shortCity(p.city)
  const addr = p.address ? (p.address.toLowerCase().includes(city.toLowerCase()) || !city ? p.address : `${p.address}, ${city}`) : ""
  const sources = p.sources ?? []
  return (
    <div className="w-full overflow-hidden font-sans text-card-foreground">
      <div
        className={cn(
          "relative grid place-items-center bg-gradient-to-br text-5xl",
          compact ? "h-16 text-4xl" : "h-24",
          tried ? "from-emerald-300 via-emerald-500 to-teal-700" : "from-orange-300 via-orange-500 to-rose-600",
        )}
      >
        <span className="drop-shadow-md">{emojiFor(p)}</span>
        <span className="absolute bottom-2 left-3.5 text-[11px] font-semibold tracking-wider text-white uppercase drop-shadow">
          {[p.neighborhood, city].filter(Boolean).join(" · ")}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h3 className="font-heading text-lg leading-tight font-semibold tracking-tight">{p.name}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{[p.cuisine, p.price].filter(Boolean).join(" · ")}</p>
          {addr && (
            <p className="mt-1.5 flex gap-1.5 text-xs text-muted-foreground">
              <MapPinIcon className="mt-px size-3.5 shrink-0" />
              {addr}
            </p>
          )}
        </div>
        {p.what_to_order && (
          <div className="rounded-lg bg-orange-500/10 px-3 py-2 text-sm">
            <div className="text-[10px] font-semibold tracking-wider text-orange-700 uppercase dark:text-orange-300">What to order</div>
            {p.what_to_order}
          </div>
        )}
        {(p.approx || p.confidence === "low") && (
          <div className="flex flex-wrap gap-1.5">
            {p.approx && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300">
                <TriangleAlertIcon /> Approximate pin
              </Badge>
            )}
            {p.confidence === "low" && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300">
                Claude wasn't sure
              </Badge>
            )}
          </div>
        )}
        {p.evidence && !compact && (
          <p className="flex gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <SearchCheckIcon className="mt-0.5 size-3.5 shrink-0" />
            {p.evidence}
          </p>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          {sources.map((u, i) => (
            <Button key={u} asChild className="col-span-2">
              <a href={u} target="_blank" rel="noopener noreferrer">
                <PlayIcon data-icon="inline-start" /> Watch {sources.length > 1 ? `reel ${i + 1}` : "the reel"}
              </a>
            </Button>
          ))}
          {/* Opens the place's own page in Google Maps (the app on a phone), where Save adds it to a list.
              Google has no API for saved lists, so this one tap is as close as it gets. */}
          <Button asChild variant="outline" className="col-span-2 border-blue-500/40 text-blue-700 hover:bg-blue-500/10 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-300">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${q}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Opens the place in Google Maps. Tap Save there to add it to a list."
            >
              <BookmarkPlusIcon data-icon="inline-start" /> Save in Google Maps
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`https://maps.apple.com/?q=${q}`} target="_blank" rel="noopener noreferrer">Apple Maps</a>
          </Button>
          <Button
            variant={tried ? "default" : "secondary"}
            className={cn(tried && "bg-emerald-600 text-white hover:bg-emerald-600/85")}
            onClick={onToggleTried}
          >
            <CheckIcon data-icon="inline-start" /> {tried ? "Tried it" : "Mark as tried"}
          </Button>
        </div>
      </div>
    </div>
  )
}
