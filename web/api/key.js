// GET  /api/key  (website, signed in) -> { key: { prefix, created_at, last_used_at } | null }
// POST /api/key  (website, signed in) -> { key: "rs_..." }  a new personal key; the old one stops working.
// The full key is only ever returned here, once. Only its hash is stored.

import { fail, json, newKey, schema, sessionUser, sql } from "./_lib.js"

export async function GET(req) {
  await schema()
  const user = await sessionUser(req)
  if (!user) return fail(401, "Sign in first.")
  const rows = await sql`SELECT prefix, created_at, last_used_at FROM api_keys WHERE user_id = ${user}`
  return json({ key: rows[0] ?? null })
}

export async function POST(req) {
  await schema()
  const user = await sessionUser(req)
  if (!user) return fail(401, "Sign in first.")
  return json({ key: await newKey(user) })
}
