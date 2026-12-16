// POST /api/device/approve  (website, signed in)  body { code }
// Connects the Mac showing that code to the signed-in user, by making them a new personal key
// (any older key stops working). The script picks the key up through /api/device/poll.

import { fail, json, newKey, schema, sessionUser, sql } from "../_lib.js"

export async function POST(req) {
  await schema()
  const user = await sessionUser(req)
  if (!user) return fail(401, "Sign in first.")
  const body = await req.json().catch(() => null)
  const code = String(body?.code ?? "").trim().toUpperCase()
  if (!/^[A-Z]{4}-[A-Z]{4}$/.test(code)) return fail(400, "That code doesn't look right.")

  const rows = await sql`SELECT user_id FROM device_codes WHERE code = ${code} AND expires_at > now()`
  if (!rows.length) return fail(404, "That code has expired. Run setup on your Mac again to get a new one.")
  if (rows[0].user_id) return fail(409, "That Mac is already connected.")

  const key = await newKey(user)
  await sql`UPDATE device_codes SET user_id = ${user}, key = ${key} WHERE code = ${code}`
  return json({ ok: true })
}
