// Shared helpers for the Reel Spots cloud API (files starting with "_" are not routes on Vercel).
//
// Two kinds of callers:
//   - the website, signed in with Clerk: "Authorization: Bearer <Clerk session token>"
//   - a user's Mac running reelspots.py:  "Authorization: Bearer rs_<personal key>"
// Personal keys are stored only as a SHA-256 hash, so a database leak doesn't leak working keys.

import { createHash, randomBytes, randomInt } from "node:crypto"
import { verifyToken } from "@clerk/backend"
import { neon } from "@neondatabase/serverless"

export const sql = neon(process.env.DATABASE_URL ?? "")

let ready
/** Creates the tables the first time an instance runs (cheap no-op afterwards). */
export function schema() {
  ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS places (
      user_id    text        NOT NULL,
      id         text        NOT NULL,
      data       jsonb       NOT NULL,
      tried_at   timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, id)
    )`
    await sql`CREATE TABLE IF NOT EXISTS device_codes (
      code        text        PRIMARY KEY,
      secret_hash text        NOT NULL UNIQUE,
      user_id     text,
      key         text,
      created_at  timestamptz NOT NULL DEFAULT now(),
      expires_at  timestamptz NOT NULL
    )`
    await sql`CREATE TABLE IF NOT EXISTS api_keys (
      hash         text        PRIMARY KEY,
      user_id      text        NOT NULL UNIQUE,
      prefix       text        NOT NULL,
      created_at   timestamptz NOT NULL DEFAULT now(),
      last_used_at timestamptz
    )`
  })().catch((e) => {
    ready = undefined
    throw e
  })
  return ready
}

export const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } })

export const fail = (status, error) => json({ error }, status)

function bearer(req) {
  const h = req.headers.get("authorization") ?? ""
  return h.startsWith("Bearer ") ? h.slice(7).trim() : ""
}

export const sha256 = (s) => createHash("sha256").update(s).digest("hex")

/** The signed-in website user's id, or null. */
export async function sessionUser(req) {
  const token = bearer(req)
  if (!token || token.startsWith("rs_")) return null
  try {
    const claims = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY })
    return claims.sub ?? null
  } catch {
    return null
  }
}

/** The user a personal key belongs to (and notes when it was last used), or null. */
export async function keyUser(req) {
  const token = bearer(req)
  if (!/^rs_[A-Za-z0-9_-]{20,100}$/.test(token)) return null
  const rows = await sql`UPDATE api_keys SET last_used_at = now() WHERE hash = ${sha256(token)} RETURNING user_id`
  return rows[0]?.user_id ?? null
}

/** Makes a new personal key for a user, replacing any old one. Returns the key (shown once). */
export async function newKey(userId) {
  const key = "rs_" + randomBytes(24).toString("base64url")
  await sql`DELETE FROM api_keys WHERE user_id = ${userId}`
  await sql`INSERT INTO api_keys (hash, user_id, prefix) VALUES (${sha256(key)}, ${userId}, ${key.slice(0, 7)})`
  return key
}

// ------------------------------------------------------------ "Approve this Mac" sign-in
//
// 1. The script calls /api/device/start and gets a short code (shown to the person) and a long
//    secret (kept by the script). It opens /?connect=CODE in the browser.
// 2. The person signs in, checks the code matches, clicks Approve: /api/device/approve makes a key.
// 3. The script polls /api/device/poll with its secret and picks the key up, once.
// Codes expire after 10 minutes; the key sits in the row only until the script collects it.

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ" // no I or O, so codes are easy to read aloud
export const DEVICE_TTL_MIN = 10

export function newDeviceCode() {
  let c = ""
  for (let i = 0; i < 8; i++) c += LETTERS[randomInt(LETTERS.length)]
  return c.slice(0, 4) + "-" + c.slice(4)
}

export const newDeviceSecret = () => randomBytes(32).toString("base64url")

// ------------------------------------------------------------ cleaning what the script sends

const STR = ["name", "city", "neighborhood", "address", "cuisine", "price", "what_to_order", "evidence", "creator", "added"]
const MAX_PLACES = 5000

const str = (v, max = 1000) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined)
const num = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null)
const httpUrl = (v) => {
  try {
    const u = new URL(v)
    return (u.protocol === "https:" || u.protocol === "http:") && v.length <= 500 ? u.href : undefined
  } catch {
    return undefined
  }
}

/** Keeps only the known fields of one place, with sane types and lengths. Null if unusable. */
export function cleanPlace(p) {
  if (!p || typeof p !== "object") return null
  const id = str(p.id, 200)
  const name = str(p.name, 200)
  if (!id || !name) return null
  const out = { id, name }
  for (const k of STR) if (k !== "name" && str(p[k])) out[k] = str(p[k])
  if (["high", "medium", "low"].includes(p.confidence)) out.confidence = p.confidence
  out.lat = num(p.lat, -90, 90)
  out.lon = num(p.lon, -180, 180)
  if (out.lat == null || out.lon == null) out.lat = out.lon = null
  if (p.approx === true) out.approx = true
  if (Array.isArray(p.sources)) {
    const s = p.sources.map(httpUrl).filter(Boolean).slice(0, 20)
    if (s.length) out.sources = s
  }
  return out
}

export function cleanPlaces(list) {
  if (!Array.isArray(list)) return null
  const seen = new Map()
  for (const p of list.slice(0, MAX_PLACES)) {
    const c = cleanPlace(p)
    if (c) seen.set(c.id, c)
  }
  return [...seen.values()]
}
