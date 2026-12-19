// Friends (website, signed in):
// GET    /api/friends            -> { me: { name, invite_code }, friends: [{ id, name, image_url, count, since }] }
// GET    /api/friends?code=XXXX  -> { inviter: { name, image_url, self, already } } for an invite link
// POST   /api/friends  { code }  -> becomes friends with the owner of that invite code
// POST   /api/friends  { reset_invite: true } -> a new invite code; old links stop working
// DELETE /api/friends?id=<id>    -> unfriends (both ways)

import { ensureProfile, fail, json, newInviteCode, schema, sessionUser, sql } from "./_lib.js"

const CODE_RE = /^[A-Z]{4}-[A-Z]{4}$/

export async function GET(req) {
  await schema()
  const me = await sessionUser(req)
  if (!me) return fail(401, "Sign in first.")
  // ?code=XXXX-XXXX: whose invite link is this? (shown before you tap "Add friend")
  const code = (new URL(req.url).searchParams.get("code") ?? "").toUpperCase()
  if (code) {
    if (!CODE_RE.test(code)) return fail(400, "That invite link doesn't look right.")
    const rows = await sql`SELECT user_id, name, image_url FROM profiles WHERE invite_code = ${code}`
    if (!rows.length) return fail(404, "That invite link doesn't work any more. Ask for a new one.")
    const r = rows[0]
    return json({ inviter: { name: r.name, image_url: r.image_url, self: r.user_id === me, already: r.user_id !== me && (await sql`SELECT 1 FROM friendships WHERE user_id = ${me} AND friend_id = ${r.user_id}`).length > 0 } })
  }
  const profile = await ensureProfile(me)
  const friends = await sql`
    SELECT p.user_id AS id, p.name, p.image_url, f.created_at AS since,
           (SELECT count(*)::int FROM places WHERE user_id = p.user_id) AS count
    FROM friendships f JOIN profiles p ON p.user_id = f.friend_id
    WHERE f.user_id = ${me} ORDER BY p.name`
  return json({ me: { name: profile.name, invite_code: profile.invite_code }, friends })
}

export async function POST(req) {
  await schema()
  const me = await sessionUser(req)
  if (!me) return fail(401, "Sign in first.")
  const body = await req.json().catch(() => ({}))

  if (body?.reset_invite === true) {
    await ensureProfile(me)
    for (let tries = 0; tries < 5; tries++) {
      const rows = await sql`UPDATE profiles SET invite_code = ${newInviteCode()} WHERE user_id = ${me} RETURNING invite_code`
        .catch(() => [])
      if (rows.length) return json({ invite_code: rows[0].invite_code })
    }
    return fail(500, "Couldn't make a new link. Try again.")
  }

  const code = String(body?.code ?? "").trim().toUpperCase()
  if (!CODE_RE.test(code)) return fail(400, "That invite link doesn't look right.")
  const owner = await sql`SELECT user_id, name FROM profiles WHERE invite_code = ${code}`
  if (!owner.length) return fail(404, "That invite link doesn't work any more. Ask for a new one.")
  const them = owner[0]
  if (them.user_id === me) return fail(400, "That's your own invite link. Send it to a friend!")
  await ensureProfile(me)
  await sql.transaction([
    sql`INSERT INTO friendships (user_id, friend_id) VALUES (${me}, ${them.user_id}) ON CONFLICT DO NOTHING`,
    sql`INSERT INTO friendships (user_id, friend_id) VALUES (${them.user_id}, ${me}) ON CONFLICT DO NOTHING`,
  ])
  return json({ ok: true, friend: { id: them.user_id, name: them.name } })
}

export async function DELETE(req) {
  await schema()
  const me = await sessionUser(req)
  if (!me) return fail(401, "Sign in first.")
  const id = new URL(req.url).searchParams.get("id")
  if (!id) return fail(400, "Which friend?")
  await sql`DELETE FROM friendships WHERE (user_id = ${me} AND friend_id = ${id}) OR (user_id = ${id} AND friend_id = ${me})`
  return json({ ok: true })
}
