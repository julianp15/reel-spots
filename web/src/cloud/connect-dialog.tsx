import { useEffect, useState } from "react"
import { CheckIcon, CopyIcon, KeyRoundIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type KeyInfo = { prefix: string; created_at: string; last_used_at: string | null } | null
type Api = <T>(path: string, init?: RequestInit) => Promise<T>

const SHORTCUT = "https://www.icloud.com/shortcuts/078462fa05814c6b95f78e5984c99993"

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
      <DialogContent className="max-h-[90dvh] grid-cols-1 overflow-y-auto sm:max-w-lg [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>Connect your Mac</DialogTitle>
          <DialogDescription>
            Your Mac does the work: it reads the reels you share, asks Claude which place it is, and sends the result here. Needs a Mac and Claude Code.
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-5">
          <Step n={1} title="Install Claude Code (if you haven't)">
            <p>Reel Spots uses your own Claude plan. Install it, run <span className="font-mono">claude</span> once and sign in:</p>
            <Code>{"curl -fsSL https://claude.ai/install.sh | bash\nclaude"}</Code>
          </Step>
          <Step n={2} title="Run setup">
            <p>Paste this into Terminal. It checks everything, connects to this map (you'll click Approve here), and keeps running in the background.</p>
            <Code>{"git clone https://github.com/julianp15/reel-spots.git ~/reel-spots\ncd ~/reel-spots && python3 reelspots.py setup"}</Code>
          </Step>
          <Step n={3} title="Add the iPhone Shortcut">
            <p>
              On your iPhone, open this link and tap <span className="text-foreground">Add Shortcut</span>. Then in Instagram,
              tap Share → Share… → <span className="text-foreground">Save to Reel Spots</span>.
            </p>
            <Button asChild size="sm" variant="outline">
              <a href={SHORTCUT} target="_blank" rel="noreferrer">
                Get the “Save to Reel Spots” Shortcut
              </a>
            </Button>
            <p className="text-xs">
              It adds each reel to a Reminders list called “Reel Spots”, which your Mac reads. If it asks which list, pick that one.
            </p>
          </Step>
        </ol>

        <details className="group rounded-lg border px-3 py-2 text-muted-foreground">
          <summary className="cursor-pointer text-xs font-medium select-none">Connect with a key instead</summary>
          <div className="mt-3 space-y-2">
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
              <p>A key lets a Mac add places to your map, and nobody else's.</p>
            )}
            {!fresh && (
              <Button size="sm" variant="outline" disabled={busy} onClick={makeKey}>
                <KeyRoundIcon data-icon="inline-start" /> {info ? "Make a new key" : "Make a key"}
              </Button>
            )}
            <p>Then run this in the reel-spots folder and paste it:</p>
            <Code>python3 reelspots.py cloud login --paste</Code>
          </div>
        </details>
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
