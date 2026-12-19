// GET  /api/places  (website, signed in)  -> { places: [...] } for the signed-in user (or ?user=<friend id>)
// POST /api/places  (reelspots.py, key)   -> replaces that user's places with the list sent:
//      body { places: [...] }. Places missing from the list are removed; "tried" ticks are kept.

import { areFriends, cleanPlaces, fail, json, keyUser, schema, sessionUser, sql } from "./_lib.js"

const MAX_BODY = 4_000_000

export async function GET(req) {
  await schema()
  const me = await sessionUser(req)
  if (!me) return fail(401, "Sign in first.")
  // ?user=<id> shows a friend's places, read-only, if you're friends.
  const other = new URL(req.url).searchParams.get("user")
  const user = other && other !== me ? other : me
  if (user !== me && !(await areFriends(me, user))) return fail(403, "You can only see your friends' lists.")
  const rows = await sql`SELECT data, tried_at FROM places WHERE user_id = ${user} ORDER BY created_at DESC`
  return json({ places: rows.map((r) => ({ ...r.data, tried_at: r.tried_at })) })
}

export async function POST(req) {
  await schema()
  const user = await keyUser(req)
  if (!user) return fail(401, "That key isn't valid. Make a new one on the website and run: reelspots.py cloud login")
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "Too much data in one go.")
  let body
  try {
    body = await req.json()
  } catch {
    return fail(400, "Expected JSON.")
  }
  const places = cleanPlaces(body?.places)
  if (!places) return fail(400, 'Expected { "places": [...] }.')

  const ids = places.map((p) => p.id)
  // An empty list is almost always a fresh or broken install, not "delete everything": keep what's there.
  if (!places.length) return json({ ok: true, total: 0, changed: 0, removed: 0 })
  const [upserted, removed] = await sql.transaction([
    sql`INSERT INTO places (user_id, id, data)
        SELECT ${user}, x->>'id', x FROM jsonb_array_elements(${JSON.stringify(places)}::jsonb) AS x
        ON CONFLICT (user_id, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
        WHERE places.data IS DISTINCT FROM EXCLUDED.data
        RETURNING id`,
    sql`DELETE FROM places WHERE user_id = ${user} AND NOT (id = ANY(${ids})) RETURNING id`,
  ])
  return json({ ok: true, total: places.length, changed: upserted.length, removed: removed.length })
}
