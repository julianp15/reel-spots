// POST /api/device/poll  (the script)  body { secret }
// -> { status: "pending" } until someone approves, then { status: "approved", key } exactly once.

import { fail, json, schema, sha256, sql } from "../_lib.js"

export async function POST(req) {
  await schema()
  const body = await req.json().catch(() => null)
  if (typeof body?.secret !== "string" || body.secret.length < 20) return fail(400, "Expected { secret }.")
  const hash = sha256(body.secret)
  // Hand the key over and forget it in one step, so it can only be collected once.
  const done = await sql`DELETE FROM device_codes WHERE secret_hash = ${hash} AND key IS NOT NULL RETURNING key`
  if (done.length) return json({ status: "approved", key: done[0].key })
  const waiting = await sql`SELECT 1 FROM device_codes WHERE secret_hash = ${hash} AND expires_at > now()`
  if (!waiting.length) return fail(410, "This code expired. Run setup again.")
  return json({ status: "pending" })
}
