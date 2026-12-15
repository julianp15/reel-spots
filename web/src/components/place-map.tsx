import { useEffect, useMemo, useRef, type MutableRefObject } from "react"
import L from "leaflet"
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet"
import { emojiFor } from "@/lib/places"
import { PlacePopup } from "@/components/place-popup"
import type { Place } from "@/types"

export interface MapApi {
  fit: (places: Place[]) => void
  focus: (id: string) => void
  zoomIn: () => void
  zoomOut: () => void
}

interface Props {
  places: Place[]
  tried: Record<string, string>
  activeId: string | null
  hoverId: string | null
  isPhone: boolean
  apiRef: MutableRefObject<MapApi | null>
  onToggleTried: (id: string) => void
  onActive: (id: string | null) => void
  onHover: (id: string | null) => void
}

function pinIcon(p: Place, done: boolean, active: boolean) {
  const cls = ["pin", done && "pin-tried", p.approx && "pin-approx", active && "pin-active"].filter(Boolean).join(" ")
  return L.divIcon({
    className: "pin-wrap",
    html: `<div class="${cls}"><span>${emojiFor(p)}</span>${done ? '<b class="pin-check">✓</b>' : ""}</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 46],
    popupAnchor: [0, -44],
  })
}

/** Gives the rest of the app a small API to move the map, with room left for the panel. */
function Controller({ apiRef, isPhone, markers }: { apiRef: Props["apiRef"]; isPhone: boolean; markers: MutableRefObject<Record<string, L.Marker>> }) {
  const map = useMap()
  useEffect(() => {
    // Keep the pin clear of the panel: on desktop the panel is on the left, on a phone it's at the bottom.
    const shift = (pt: L.Point) =>
      isPhone ? pt.subtract([0, innerHeight * 0.05]) : pt.subtract([200, Math.min(200, innerHeight * 0.22)])
    apiRef.current = {
      fit(places) {
        const pts = places.filter((p) => p.lat != null && p.lon != null).map((p) => L.latLng(p.lat!, p.lon!))
        if (!pts.length) return
        if (pts.length === 1) {
          const z = 14
          const c = isPhone ? map.project(pts[0], z).add([0, innerHeight * 0.2]) : map.project(pts[0], z).subtract([200, 0])
          map.setView(map.unproject(c, z), z)
          return
        }
        map.fitBounds(L.latLngBounds(pts), {
          paddingTopLeft: isPhone ? [40, 60] : [460, 70],
          paddingBottomRight: isPhone ? [40, innerHeight * 0.55] : [90, 70],
          maxZoom: 14,
        })
      },
      focus(id) {
        const m = markers.current[id]
        if (!m) return
        const z = Math.max(map.getZoom(), 15)
        map.flyTo(map.unproject(shift(map.project(m.getLatLng(), z)), z), z, { duration: 0.8 })
        map.once("moveend", () => m.openPopup())
      },
      zoomIn: () => map.zoomIn(),
      zoomOut: () => map.zoomOut(),
    }
  }, [apiRef, isPhone, map, markers])
  return null
}

export function PlaceMap({ places, tried, activeId, hoverId, isPhone, apiRef, onToggleTried, onActive, onHover }: Props) {
  const markers = useRef<Record<string, L.Marker>>({})
  const located = useMemo(() => places.filter((p) => p.lat != null && p.lon != null), [places])

  return (
    <MapContainer
      center={[39.5, -98.35]}
      zoom={4}
      zoomControl={false}
      worldCopyJump
      className="fixed inset-0 z-0 bg-background"
      attributionControl
    >
      {/* Free street map from Esri, no API key needed. (CARTO now needs a key, and OpenStreetMap's
          own tile servers refuse pages opened from a file.) */}
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
        maxZoom={19}
        attribution='Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Controller apiRef={apiRef} isPhone={isPhone} markers={markers} />
      {located.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat!, p.lon!]}
          icon={pinIcon(p, !!tried[p.id], activeId === p.id || hoverId === p.id)}
          title={p.name}
          riseOnHover
          zIndexOffset={activeId === p.id || hoverId === p.id ? 1000 : 0}
          ref={(m) => {
            if (m) markers.current[p.id] = m
            else delete markers.current[p.id]
          }}
          eventHandlers={{
            popupopen: () => onActive(p.id),
            popupclose: () => onActive(null),
            mouseover: () => onHover(p.id),
            mouseout: () => onHover(null),
          }}
        >
          <Popup
            maxWidth={isPhone ? 270 : 310}
            minWidth={isPhone ? 270 : 310}
            autoPanPaddingTopLeft={isPhone ? [20, 20] : [440, 30]}
            autoPanPaddingBottomRight={isPhone ? [20, innerHeight * 0.55] : [30, 30]}
          >
            <PlacePopup place={p} tried={!!tried[p.id]} onToggleTried={() => onToggleTried(p.id)} compact={isPhone} />
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
