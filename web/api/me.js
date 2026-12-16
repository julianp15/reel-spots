// DELETE /api/me  (website, signed in) -> deletes all of this user's places and their personal key.

import { fail, json, schema, sessionUser, sql } from "./_lib.js"

export async function DELETE(req) {
  await schema()
  const user = await sessionUser(req)
  if (!user) return fail(401, "Sign in first.")
  await sql.transaction([
    sql`DELETE FROM places WHERE user_id = ${user}`,
    sql`DELETE FROM api_keys WHERE user_id = ${user}`,
  ])
  return json({ ok: true })
}
