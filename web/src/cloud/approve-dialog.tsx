import { useState } from "react"
import { LaptopIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { clearPendingCode, pendingCode } from "./pending"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Api = <T>(path: string, init?: RequestInit) => Promise<T>

export const pendingConnectCode = () => pendingCode("connect")
const clearCode = () => clearPendingCode("connect")

/** "Connect this Mac?" with Approve / Not me. Approving makes the key the Mac is waiting for. */
export function ApproveDialog({ code, api, onDone }: { code: string; api: Api; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const close = () => {
    clearCode()
    onDone()
  }
  const approve = async () => {
    setBusy(true)
    try {
      await api("device/approve", { method: "POST", body: JSON.stringify({ code }) })
      setDone(true)
      clearCode()
    } catch (e) {
      toast.error("Couldn't connect", { description: String((e as Error).message) })
      close()
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 grid size-10 place-items-center rounded-xl bg-muted">
            <LaptopIcon className="size-5" />
          </div>
          <DialogTitle>{done ? "Your Mac is connected 🎉" : "Connect your Mac?"}</DialogTitle>
          <DialogDescription>
            {done
              ? "Head back to Terminal: setup will finish by itself. New reels will show up on this map."
              : "A Mac is asking to add places to your map. Only approve if you just ran setup on your own Mac."}
          </DialogDescription>
        </DialogHeader>
        {!done && (
          <div className="rounded-xl border bg-muted/40 py-4 text-center">
            <div className="text-xs text-muted-foreground">Check Terminal shows the same code</div>
            <div className="mt-1 font-mono text-2xl font-semibold tracking-widest">{code}</div>
          </div>
        )}
        <DialogFooter>
          {done ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={close} disabled={busy}>
                Not me
              </Button>
              <Button onClick={approve} disabled={busy}>
                Approve
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
