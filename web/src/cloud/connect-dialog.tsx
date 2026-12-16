import { useEffect, useState } from "react"
import { CheckIcon, CopyIcon, KeyRoundIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type KeyInfo = { prefix: string; created_at: string; last_used_at: string | null } | null
type Api = <T>(path: string, init?: RequestInit) => Promise<T>

const REPO = "https://github.com/julianp15/reel-spots"

function Code({ children }: { children: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="group relative">
      <pre className="overflow-x-auto rounded-lg bg-muted px-3 py-2 pr-10 font-mono text-xs leading-relaxed">{children}</pre>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Copy"
        className="absolute top-1.5 right-1.5"
        onClick={() => {
          navigator.clipboard.writeText(children)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="space-y-2">
      <div className="flex items-center gap-2 font-medium">
        <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] text-background">{n}</span>
        {title}
      </div>
      <div className="space-y-2 pl-7 text-muted-foreground">{children}</div>
    </li>
  )
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "never")

/** The steps to connect a Mac: get the script, make a personal key, log the script in. */
export function ConnectDialog({ open, onOpenChange, api }: { open: boolean; onOpenChange: (o: boolean) => void; api: Api }) {
  const [info, setInfo] = useState<KeyInfo>(null)
  const [fresh, setFresh] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return setFresh("")
    api<{ key: KeyInfo }>("key").then((r) => setInfo(r.key), () => {})
  }, [open, api])

  const makeKey = async () => {
    if (info && !confirm("Make a new key? The old one stops working, so you'll need to log in again on your Mac.")) return
    setBusy(true)
    try {
      const { key } = await api<{ key: string }>("key", { method: "POST" })
      setFresh(key)
      setInfo({ prefix: key.slice(0, 7), created_at: new Date().toISOString(), last_used_at: null })
    } catch (e) {
      toast.error("Couldn't make a key", { description: String((e as Error).message) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Connect your Mac</DialogTitle>
          <DialogDescription>
            Your Mac does the work: it reads the reels you share, asks Claude which place it is, and sends the result here.
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-5">
          <Step n={1} title="Set up the script">
            <p>
              You need a Mac with Claude Code installed. Follow the{" "}
              <a className="underline underline-offset-2" href={REPO + "#setup"} target="_blank" rel="noreferrer">
                setup steps on GitHub
              </a>
              , or run:
            </p>
            <Code>{"git clone https://github.com/julianp15/reel-spots.git\ncd reel-spots && python3 reelspots.py setup"}</Code>
          </Step>
          <Step n={2} title="Make your personal key">
            {fresh ? (
              <>
                <p className="text-foreground">Copy it now. It's only shown once.</p>
                <Code>{fresh}</Code>
              </>
            ) : info ? (
              <p>
                You have a key (<span className="font-mono">{info.prefix}…</span>), made {when(info.created_at)}, last used {when(info.last_used_at)}.
              </p>
            ) : (
              <p>This lets your Mac add places to your map, and nobody else's.</p>
            )}
            {!fresh && (
              <Button size="sm" variant={info ? "outline" : "default"} disabled={busy} onClick={makeKey}>
                <KeyRoundIcon data-icon="inline-start" /> {info ? "Make a new key" : "Make my key"}
              </Button>
            )}
          </Step>
          <Step n={3} title="Connect it">
            <p>In the reel-spots folder, run this and paste the key when asked:</p>
            <Code>python3 reelspots.py cloud login</Code>
            <p>From then on, every reel you save shows up here within a minute. Keep the key private, like a password.</p>
          </Step>
        </ol>
        <div className="border-t pt-3 text-xs text-muted-foreground">
          Want out?{" "}
          <button
            className="underline underline-offset-2 hover:text-destructive"
            onClick={async () => {
              if (!confirm("Delete all your saved spots and your key from Reel Spots? This can't be undone.")) return
              try {
                await api("me", { method: "DELETE" })
                toast.success("Your spots and key are deleted")
                setInfo(null)
                setFresh("")
              } catch (e) {
                toast.error("Couldn't delete", { description: String((e as Error).message) })
              }
            }}
          >
            Delete all my data
          </button>
          . To close your account too, use Manage account in the profile menu.
        </div>
      </DialogContent>
    </Dialog>
  )
}
