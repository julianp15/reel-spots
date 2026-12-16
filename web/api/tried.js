// POST /api/tried  (website, signed in)  body { id, tried: true|false } -> ticks a place on or off.

import { fail, json, schema, sessionUser, sql } from "./_lib.js"

export async function POST(req) {
  await schema()
  const user = await sessionUser(req)
  if (!user) return fail(401, "Sign in first.")
  const body = await req.json().catch(() => null)
  if (typeof body?.id !== "string" || typeof body?.tried !== "boolean") return fail(400, "Expected { id, tried }.")
  const rows = await sql`UPDATE places SET tried_at = ${body.tried ? new Date().toISOString() : null}
                         WHERE user_id = ${user} AND id = ${body.id} RETURNING tried_at`
  if (!rows.length) return fail(404, "No such place.")
  return json({ ok: true, tried_at: rows[0].tried_at })
}
