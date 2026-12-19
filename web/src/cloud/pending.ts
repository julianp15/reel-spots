/**
 * A code that arrived in the link (?connect=ABCD-EFGH or ?friend=ABCD-EFGH). It's kept in
 * sessionStorage so it survives signing in (which can leave the page), and taken out of the
 * address bar so a refresh or a shared screenshot doesn't repeat it.
 */
const CODE_RE = /^[A-Z]{4}-[A-Z]{4}$/

export function pendingCode(param: string): string | null {
  const key = `reelspots-${param}`
  const url = new URL(location.href)
  const fromUrl = (url.searchParams.get(param) ?? "").toUpperCase()
  if (CODE_RE.test(fromUrl)) {
    sessionStorage.setItem(key, fromUrl)
    url.searchParams.delete(param)
    history.replaceState(null, "", url.pathname + url.search + url.hash)
  }
  const saved = sessionStorage.getItem(key)
  return saved && CODE_RE.test(saved) ? saved : null
}

export const clearPendingCode = (param: string) => sessionStorage.removeItem(`reelspots-${param}`)
