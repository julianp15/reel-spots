// POST /api/device/start  (no sign-in) -> { code, secret, url, interval, expires_in }
// Starts connecting a Mac. The script shows `code`, opens `url`, and polls with `secret`.

import { DEVICE_TTL_MIN, json, newDeviceCode, newDeviceSecret, schema, sha256, sql } from "../_lib.js"

export async function POST(req) {
  await schema()
  await sql`DELETE FROM device_codes WHERE expires_at < now()`
  // Keep this unauthenticated endpoint from being used to fill the table.
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM device_codes`
  if (n > 500) return json({ error: "Too many people connecting right now. Try again in a few minutes." }, 429)

  const secret = newDeviceSecret()
  for (let tries = 0; tries < 5; tries++) {
    const code = newDeviceCode()
    const rows = await sql`INSERT INTO device_codes (code, secret_hash, expires_at)
      VALUES (${code}, ${sha256(secret)}, now() + ${DEVICE_TTL_MIN + " minutes"}::interval)
      ON CONFLICT (code) DO NOTHING RETURNING code`
    if (rows.length) {
      const origin = new URL(req.url).origin
      return json({ code, secret, url: `${origin}/?connect=${code}`, interval: 3, expires_in: DEVICE_TTL_MIN * 60 })
    }
  }
  return json({ error: "Couldn't make a code. Try again." }, 500)
}
