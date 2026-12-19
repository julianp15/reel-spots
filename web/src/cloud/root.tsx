import { useCallback, useEffect, useRef, useState } from "react"
import { ClerkProvider, SignIn, UserButton, useAuth } from "@clerk/react"
import { ArrowLeftIcon, LaptopIcon, LoaderCircleIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"
import App from "@/App"
import { Button } from "@/components/ui/button"
import { useDarkMode } from "@/lib/places"
import type { Place } from "@/types"
import { ApproveDialog, pendingConnectCode } from "./approve-dialog"
import { Analytics } from "@vercel/analytics/react"
import { ConnectDialog } from "./connect-dialog"
import { AddFriendDialog, Avatar, type Friend, FriendsDialog, pendingFriendCode } from "./friends"

const PUBLISHABLE_KEY = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ?? import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) as
  | string
  | undefined
const REPO = "https://github.com/julianp15/reel-spots"

// Clerk fills its screens with the app name set in Clerk ("clerk-aquamarine-flame"); say Reel Spots instead.
const APP = "Reel Spots"
const toContinue = { subtitle: `to continue to ${APP}` }
const localization = {
  signIn: {
    start: { title: `Sign in to ${APP}`, titleCombined: `Sign in to ${APP}`, subtitle: "Welcome back! Sign in to see your map.", subtitleCombined: "Welcome back! Sign in to see your map." },
    password: toContinue,
    emailCode: toContinue,
    emailLink: toContinue,
    phoneCode: toContinue,
  },
  signUp: {
    start: { title: `Create your ${APP} account`, titleCombined: `Create your ${APP} account`, subtitle: "Get your own private map of places to try.", subtitleCombined: "Get your own private map of places to try." },
    emailCode: toContinue,
    emailLink: toContinue,
    phoneCode: toContinue,
    continue: { title: "Fill in missing fields", subtitle: `to continue to ${APP}` },
  },
}

/** The hosted, multi-user Reel Spots: sign in, then see the map your own Mac fills in. */
export function CloudRoot() {
  if (!PUBLISHABLE_KEY) return <Centered>Sign-in isn't set up yet (the Clerk publishable key is missing).</Centered>
  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/" localization={localization}>
      <Gate />
      {/* Visit counts only. Links can carry invite or connect codes, so the address is sent without them. */}
      <Analytics beforeSend={(e) => ({ ...e, url: e.url.split(/[?#]/)[0] })} />
    </ClerkProvider>
  )
}

function Gate() {
  useDarkMode()
  const { isLoaded, isSignedIn } = useAuth()
  if (!isLoaded)
    return (
      <Centered>
        <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" />
      </Centered>
    )
  return isSignedIn ? <CloudMap /> : <Landing />
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-dvh place-items-center p-6 text-center text-sm text-muted-foreground">{children}</div>
}

function Landing() {
  const code = pendingConnectCode()
  const friendCode = pendingFriendCode()
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-5xl content-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-center md:gap-10 md:py-12">
      <div className="text-center md:text-left">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-orange-400 via-orange-500 to-rose-600 text-2xl shadow-lg shadow-orange-500/30 md:mx-0">
          📍
        </div>
        <h1 className="mt-5 font-heading text-3xl font-semibold tracking-tight sm:text-5xl md:mt-6">Reel Spots</h1>
        <p className="mx-auto mt-2 max-w-md text-base text-pretty text-muted-foreground sm:text-lg md:mx-0 md:mt-3">
          Share a food reel from Instagram and the restaurant lands on your own map.
        </p>
      </div>

      {/* Sign-in comes right after the title on phones, and sits on the right on bigger screens. */}
      <div className="flex w-full flex-col items-center gap-3 md:row-span-2 md:w-auto">
        {code && (
          <p className="w-full max-w-[25rem] rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-3 text-center text-sm">
            Sign in to connect your Mac. Its code is <span className="font-mono font-semibold">{code}</span>.
          </p>
        )}
        {friendCode && !code && (
          <p className="w-full max-w-[25rem] rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-3 text-center text-sm">
            A friend invited you 🎉 Sign in (or sign up) to see their list.
          </p>
        )}
        <SignIn
          routing="hash"
          appearance={{
            elements: {
              rootBox: "w-full max-w-[25rem]",
              cardBox: "w-full max-w-full shadow-none sm:shadow-lg",
            },
          }}
        />
      </div>

      <div className="mx-auto w-full max-w-md md:mx-0">
        <ol className="space-y-3 text-sm">
          {[
            "Sign in to get your own private map.",
            "Run the Reel Spots script on your Mac and connect it with your personal key.",
            "Share reels to the “Save to Reel Spots” shortcut. Claude works out the place and it shows up here.",
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium">{i + 1}</span>
              <span className="pt-0.5 text-muted-foreground">{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-muted-foreground">
          Needs a Mac and Claude Code. <a className="underline underline-offset-2" href={REPO}>How it works on GitHub</a> ·
          Made by <a className="underline underline-offset-2" href="https://julianpatterson.dev">Julian Patterson</a>
        </p>
      </div>
    </main>
  )
}

type CloudPlace = Place & { tried_at?: string | null }

function CloudMap() {
  const { getToken } = useAuth()
  const [places, setPlaces] = useState<Place[]>([])
  const [tried, setTried] = useState<Record<string, string>>({})
  const [loaded, setLoaded] = useState(false)
  const [connectOpen, setConnectOpen] = useState(false)
  const [approveCode, setApproveCode] = useState(pendingConnectCode)
  const [friendCode, setFriendCode] = useState(pendingFriendCode)
  const [friendsOpen, setFriendsOpen] = useState(false)
  // Whose map is on screen: null = yours, or a friend's (read-only).
  const [viewing, setViewing] = useState<Pick<Friend, "id" | "name" | "image_url"> | null>(null)
  const last = useRef("")

  const api = useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
      const token = await getToken()
      const r = await fetch(`/api/${path}`, {
        ...init,
        headers: { ...init.headers, authorization: `Bearer ${token}`, "content-type": "application/json" },
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.error || `Request failed (${r.status})`)
      return body as T
    },
    [getToken],
  )

  // Load the places, then re-check every 10 seconds while the tab is open, so new reels appear by themselves.
  useEffect(() => {
    let stopped = false
    const load = async () => {
      if (document.visibilityState === "hidden") return
      try {
        const { places: rows } = await api<{ places: CloudPlace[] }>(viewing ? `places?user=${encodeURIComponent(viewing.id)}` : "places")
        if (stopped) return
        const text = JSON.stringify(rows)
        if (text !== last.current) {
          last.current = text
          setPlaces(rows.map(({ tried_at: _, ...p }) => p))
          setTried(Object.fromEntries(rows.filter((p) => p.tried_at).map((p) => [p.id, p.tried_at!])))
        }
      } catch (e) {
        if (stopped) return
        if (viewing) {
          toast.error(`Couldn't load ${viewing.name}'s list`, { description: String((e as Error).message) })
          setViewing(null)
        } else if (!loaded) toast.error("Couldn't load your spots", { description: String((e as Error).message) })
      } finally {
        if (!stopped) setLoaded(true)
      }
    }
    // Switching maps: start empty, so the new list doesn't look like a pile of "new spots".
    last.current = ""
    setPlaces([])
    setTried({})
    load()
    const id = setInterval(load, 10_000)
    document.addEventListener("visibilitychange", load)
    return () => {
      stopped = true
      clearInterval(id)
      document.removeEventListener("visibilitychange", load)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, viewing])

  // First visit with nothing on the map: open the "connect your Mac" steps.
  // Only on the very first load: switching back from a friend's map briefly shows an empty list.
  const checkedFirstLoad = useRef(false)
  useEffect(() => {
    if (!loaded || checkedFirstLoad.current) return
    checkedFirstLoad.current = true
    if (!places.length && !approveCode && !friendCode && !viewing) setConnectOpen(true)
  }, [loaded, places.length, approveCode, friendCode, viewing])

  const toggle = useCallback(
    (id: string) => {
      const nowTried = !tried[id]
      setTried((t) => {
        const next = { ...t }
        if (nowTried) next[id] = new Date().toISOString()
        else delete next[id]
        return next
      })
      api("tried", { method: "POST", body: JSON.stringify({ id, tried: nowTried }) }).catch((e) => {
        toast.error("Couldn't save that", { description: String((e as Error).message) })
        setTried((t) => {
          const next = { ...t }
          if (nowTried) delete next[id]
          else next[id] = new Date().toISOString()
          return next
        })
      })
    },
    [api, tried],
  )

  if (!loaded)
    return (
      <Centered>
        <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" />
      </Centered>
    )

  return (
    <>
      {viewing && (
        <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 z-[700] flex max-w-[calc(100vw-6rem)] -translate-x-1/2 items-center gap-2 rounded-full border bg-background/90 py-1 pr-1 pl-1.5 shadow-lg backdrop-blur-xl md:left-[calc(50%+210px)]">
          <Avatar name={viewing.name} src={viewing.image_url} className="size-7" />
          <span className="truncate text-sm">
            <span className="font-medium">{viewing.name.split(" ")[0]}'s</span> map
          </span>
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => setViewing(null)}>
            <ArrowLeftIcon data-icon="inline-start" /> Mine
          </Button>
        </div>
      )}
      <App
        key={viewing?.id ?? "me"}
        places={places}
        readOnly={
          viewing
            ? { title: `This is ${viewing.name.split(" ")[0]}'s list`, description: "Only they can tick spots off. Tap “Mine” to go back to yours." }
            : undefined
        }
        tried={tried}
        onToggle={toggle}
        headerAction={
          <>
            <Button variant="ghost" size="icon" aria-label="Friends" title="Friends" onClick={() => setFriendsOpen(true)}>
              <UsersIcon />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Connect your Mac" title="Connect your Mac" onClick={() => setConnectOpen(true)}>
              <LaptopIcon />
            </Button>
            <UserButton />
          </>
        }
        emptyHint={
          viewing ? (
            `${viewing.name.split(" ")[0]} hasn't saved any spots yet.`
          ) : (
          <>
            Connect your Mac to start filling your map.{" "}
            <button className="underline underline-offset-2" onClick={() => setConnectOpen(true)}>
              Show me how
            </button>
          </>
          )
        }
      />
      <ConnectDialog open={connectOpen} onOpenChange={setConnectOpen} api={api} />
      {approveCode && <ApproveDialog code={approveCode} api={api} onDone={() => setApproveCode(null)} />}
      <FriendsDialog
        open={friendsOpen}
        onOpenChange={setFriendsOpen}
        api={api}
        onView={(f) => {
          setFriendsOpen(false)
          setViewing(f)
        }}
      />
      {friendCode && !approveCode && (
        <AddFriendDialog
          code={friendCode}
          api={api}
          onDone={(added) => {
            setFriendCode(null)
            if (added) setViewing({ id: added.id, name: added.name, image_url: null })
          }}
        />
      )}
    </>
  )
}
