import { useCallback, useEffect, useState } from "react"
import { CheckIcon, CopyIcon, MapIcon, RefreshCwIcon, Share2Icon, UserMinusIcon, UserPlusIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { clearPendingCode, pendingCode } from "./pending"

type Api = <T>(path: string, init?: RequestInit) => Promise<T>
export type Friend = { id: string; name: string; image_url: string | null; count: number; since: string }
type FriendsReply = { me: { name: string; invite_code: string }; friends: Friend[] }

export const pendingFriendCode = () => pendingCode("friend")
const inviteUrl = (code: string) => `${location.origin}/?friend=${code}`
const firstName = (name: string) => name.split(" ")[0]

export function Avatar({ name, src, className = "size-9" }: { name: string; src?: string | null; className?: string }) {
  return src ? (
    <img src={src} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${className} grid shrink-0 place-items-center rounded-full bg-muted text-sm font-medium`}>{name[0]?.toUpperCase()}</span>
  )
}

/** Your invite link, and your friends with "View map" / remove. */
export function FriendsDialog({
  open,
  onOpenChange,
  api,
  onView,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  api: Api
  onView: (f: Friend) => void
}) {
  const [data, setData] = useState<FriendsReply | null>(null)
  const [copied, setCopied] = useState(false)

  const load = useCallback(() => api<FriendsReply>("friends").then(setData, (e) => toast.error("Couldn't load friends", { description: String(e.message) })), [api])
  useEffect(() => {
    if (open) load()
  }, [open, load])

  const link = data ? inviteUrl(data.me.invite_code) : ""
  const share = async () => {
    const text = "Add me on Reel Spots so we can see each other's food lists 📍"
    if (navigator.share) {
      try {
        await navigator.share({ title: "Reel Spots", text, url: link })
        return
      } catch {
        /* cancelled: fall back to copying */
      }
    }
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const resetLink = async () => {
    if (!confirm("Make a new invite link? Your old link stops working. Friends you already have stay.")) return
    try {
      const { invite_code } = await api<{ invite_code: string }>("friends", { method: "POST", body: JSON.stringify({ reset_invite: true }) })
      setData((d) => d && { ...d, me: { ...d.me, invite_code } })
      toast.success("New invite link ready")
    } catch (e) {
      toast.error("Couldn't make a new link", { description: String((e as Error).message) })
    }
  }
  const remove = async (f: Friend) => {
    if (!confirm(`Remove ${f.name}? You'll stop seeing each other's lists.`)) return
    try {
      await api(`friends?id=${encodeURIComponent(f.id)}`, { method: "DELETE" })
      setData((d) => d && { ...d, friends: d.friends.filter((x) => x.id !== f.id) })
    } catch (e) {
      toast.error("Couldn't remove", { description: String((e as Error).message) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] grid-cols-1 overflow-y-auto sm:max-w-md [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>Friends</DialogTitle>
          <DialogDescription>Friends can see each other's lists. Only people you send your link to can add you.</DialogDescription>
        </DialogHeader>

        <section className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">Your invite link</div>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{link || "…"}</div>
            <Button size="sm" onClick={share} disabled={!data}>
              {copied ? <CheckIcon data-icon="inline-start" /> : "share" in navigator ? <Share2Icon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
              {copied ? "Copied" : "share" in navigator ? "Share" : "Copy"}
            </Button>
          </div>
          <button className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={resetLink} disabled={!data}>
            <RefreshCwIcon className="size-3" /> Make a new link
          </button>
        </section>

        <section className="space-y-1">
          <div className="text-xs font-medium text-muted-foreground">{data ? `${data.friends.length} friend${data.friends.length === 1 ? "" : "s"}` : "Friends"}</div>
          {data && !data.friends.length && (
            <div className="flex flex-col items-center rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              <UsersIcon className="mb-2 size-5" />
              No friends yet. Send your link to someone who loves food reels as much as you do.
            </div>
          )}
          {data?.friends.map((f) => (
            <div key={f.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
              <Avatar name={f.name} src={f.image_url} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{f.name}</div>
                <div className="text-xs text-muted-foreground">{f.count} spot{f.count === 1 ? "" : "s"}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => onView(f)}>
                <MapIcon data-icon="inline-start" /> View
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label={`Remove ${f.name}`} title="Remove friend" onClick={() => remove(f)}>
                <UserMinusIcon />
              </Button>
            </div>
          ))}
        </section>
      </DialogContent>
    </Dialog>
  )
}

/** Shown after opening someone's invite link: "Add Sam as a friend?" */
export function AddFriendDialog({ code, api, onDone }: { code: string; api: Api; onDone: (added?: { id: string; name: string }) => void }) {
  const [inviter, setInviter] = useState<{ name: string; image_url: string | null; self: boolean; already: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const close = (added?: { id: string; name: string }) => {
    clearPendingCode("friend")
    onDone(added)
  }
  useEffect(() => {
    api<{ inviter: NonNullable<typeof inviter> }>(`friends?code=${code}`).then(
      (r) => setInviter(r.inviter),
      (e) => {
        toast.error("That invite link didn't work", { description: String(e.message) })
        close()
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, api])

  const add = async () => {
    setBusy(true)
    try {
      const r = await api<{ friend: { id: string; name: string } }>("friends", { method: "POST", body: JSON.stringify({ code }) })
      toast.success(`You and ${firstName(r.friend.name)} are friends 🎉`)
      close(r.friend)
    } catch (e) {
      toast.error("Couldn't add friend", { description: String((e as Error).message) })
      close()
    } finally {
      setBusy(false)
    }
  }

  if (!inviter) return null
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader className="items-center text-center">
          <Avatar name={inviter.name} src={inviter.image_url} className="mb-1 size-14" />
          <DialogTitle>
            {inviter.self ? "That's your own link" : inviter.already ? `You're already friends with ${firstName(inviter.name)}` : `Add ${inviter.name} as a friend?`}
          </DialogTitle>
          <DialogDescription>
            {inviter.self
              ? "Send it to a friend so they can add you."
              : inviter.already
                ? "Open Friends to see their list."
                : "You'll be able to see each other's Reel Spots lists."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          {inviter.self || inviter.already ? (
            <Button onClick={() => close()}>OK</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => close()} disabled={busy}>
                Not now
              </Button>
              <Button onClick={add} disabled={busy}>
                <UserPlusIcon data-icon="inline-start" /> Add friend
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
