<div align="center">

# 📍 Reel Spots

**Share a food reel from your iPhone. It shows up as a pin on your own map.**

Instagram captions in, a searchable "places to try" map out. Claude reads each post,
works out which restaurant it's about and where it is, and pins it.

![Python](https://img.shields.io/badge/Python-standard_library_only-3776AB?logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-components-000000?logo=shadcnui&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-maps-199900?logo=leaflet&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-Code-D97757?logo=anthropic&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img alt="Reel Spots map with a list of saved restaurants grouped by city" src="docs/screenshot-light.png">
</picture>

<sub>Screenshot uses made-up demo places from <a href="docs/demo-places.json"><code>docs/demo-places.json</code></a>.</sub>

</div>

---

## How it works

```mermaid
flowchart LR
    A["📱 iPhone<br/>Share → Save to Reel Spots"] -->|adds a reminder| B["✅ Reminders<br/>“Reel Spots” list"]
    B -->|syncs to your Mac in seconds| C["🐍 reelspots.py<br/>(runs in the background)"]
    C -->|caption| D{"🤖 Claude"}
    D -->|"unclear? look at the cover picture"| D
    D -->|"still unclear? search the web"| D
    D -->|name, city, address| E["🗺️ OpenStreetMap<br/>address → coordinates"]
    E --> F["map.html<br/>open in any browser"]
```

1. You share a reel to the **Save to Reel Spots** shortcut on your iPhone. It adds the link to a **Reel Spots** list in Reminders, which syncs to your Mac within seconds. Once the place is pinned, the reminder is ticked off.
2. On your Mac, `reelspots.py` notices the new link and fetches the post's public caption (no video is downloaded).
3. **Claude** reads the caption and pulls out each restaurant, the city and what to order.
   - If the caption doesn't make it clear, Claude looks at the post's **cover picture** for names on screen.
   - If it's still unclear (say, only an `@handle`), Claude **searches the web** to find the city and address.
4. The address is turned into map coordinates with OpenStreetMap, and `map.html` is rebuilt.

Everything runs on your Mac. Claude is used through **your Claude plan** via Claude Code, so there's no API key and no extra bill.

## Features

- 🍔 **Emoji pins by cuisine** (burgers, ramen, coffee, cocktails…) that turn green with a ✓ once you've tried a place
- 🔎 **Search** names, dishes and neighborhoods (press <kbd>/</kbd>), filter by **city** or **To try / Tried**
- 🗂️ **List grouped by city** with "what to order" from the reel
- 🎬 One click to **watch the reel** again or open the place in **Google Maps / Apple Maps**
- 🧠 Shows **why** a pin is where it is (for example "confirmed from the caption's address")
- 🌗 **Light and dark mode** that follow your Mac
- 📱 **Phone layout** with a bottom sheet
- 🔁 **No duplicates**: the same place from two reels becomes one pin listing both reels
- 📦 The map is **one self-contained HTML file**: bookmark it, it works offline except for the map tiles

---

## Setup

### 1. Mac (5 minutes)

Install [Claude Code](https://claude.com/claude-code) and sign in with your Claude account:

```bash
curl -fsSL https://claude.ai/install.sh | bash
claude            # pick "Claude account with subscription", sign in, then /exit
```

Then run setup. It walks you through everything:

```bash
git clone https://github.com/julianp15/reel-spots.git ~/reel-spots
cd ~/reel-spots && python3 reelspots.py setup
```

Setup checks Claude Code and tests it on a sample caption, makes the **Reel Spots** Reminders list,
offers to put your map on the [website](https://reelspots.julianpatterson.dev) (your browser opens; you
sign in and click **Approve**, no keys to copy), and starts the background job. It's safe to run again
any time: it skips what's done and fixes what isn't.

Try it with any food reel:

```bash
python3 reelspots.py add "https://www.instagram.com/reel/XXXXXXXX/"
python3 reelspots.py map        # opens the map
```

> [!NOTE]
> If `ANTHROPIC_API_KEY` is set in your shell, Claude Code would bill the API instead of your plan.
> The script removes that variable before it calls Claude Code, but you can also remove it from `~/.zshrc`.

### 2. iPhone Shortcut (1 minute)

On your iPhone, open **[Save to Reel Spots](https://www.icloud.com/shortcuts/078462fa05814c6b95f78e5984c99993)** and tap **Add Shortcut**. It adds each shared link
to the **Reel Spots** Reminders list (`setup` makes that list on your Mac; it syncs to your phone through iCloud).
If the shortcut asks which list to use, pick **Reel Spots**.

<details>
<summary>Or build it yourself</summary>

In the **Shortcuts** app:

1. Tap **+** and name the shortcut **Save to Reel Spots**.
2. Tap **ⓘ**, turn on **Show in Share Sheet**, then tap Done.
3. In *Receive **Any** input from **Share Sheet***, tap **Any**, select only **URLs** and **Text**, and set *If there's no input* to **Get Clipboard**.
4. Add **Add New Reminder**: title **Shortcut Input**, list **Reel Spots** (run `setup` first so the list exists).
5. Add **Show Notification** with `Saved to Reel Spots 📍`.
</details>

In Instagram: **Share (paper plane) → Share…** (the square-with-arrow icon, not the row of friends), then scroll down to **Save to Reel Spots**.

<details>
<summary>Can't find it in the share sheet?</summary>

Scroll to the very bottom, tap **Edit Actions…** and tap the green **+** next to it to pin it near the top.
If it's still missing, open the shortcut, tap **ⓘ**, check **Show in Share Sheet** is on and that the input types include **URLs**, then fully close and reopen Instagram.
</details>

<details>
<summary>Add a hint when the caption doesn't name the place</summary>

Add an **Ask for Input** action ("Place name? (optional)") before the *Add New Reminder* step, and put
**Provided Input** in the reminder's **Notes**. Any text next to the link is passed to Claude as a hint.
You can also type a hint into the reminder's notes yourself before the Mac picks it up.
</details>

### 3. Keep it running

Setup already did this if you said yes. To do it by hand:

```bash
./run-in-background.sh          # starts at login and runs silently
./run-in-background.sh off      # stop it
python3 reelspots.py watch      # or: run in this terminal, checking every 60s
```

While it runs, the map is live at **http://localhost:8737**: keep it open and new spots appear by themselves
(only your Mac can open it). You can still open `~/Code/reel-spots/map.html` directly, but then you need to refresh it.

The first time the background job reads Reminders, macOS may ask whether **Python** can control
**Reminders**: click **OK**.

<details>
<summary>Older setup: the Shortcut appends to <code>ReelSpots/inbox.txt</code> in iCloud Drive</summary>

That still works, and the script reads both. But iCloud Drive can take minutes to hours to sync files
from Shortcuts, which is why Reminders is now the default.

> [!IMPORTANT]
> macOS protects the iCloud folder the Shortcut writes to. Give **Python** Full Disk Access in
> **System Settings → Privacy & Security → Full Disk Access** (use **+** and press <kbd>⌘</kbd><kbd>⇧</kbd><kbd>G</kbd> to paste the path
> `/Library/Developer/CommandLineTools/Library/Frameworks/Python3.framework/Versions/3.9/Resources/Python.app`),
> then run `./run-in-background.sh` again. The background job launches that Python directly so the permission applies.
</details>

---

## Everyday commands

| Command | What it does |
|---|---|
| `python3 reelspots.py` | process new links once and rebuild the map |
| `python3 reelspots.py add URL "Owamni, Minneapolis"` | add or redo one reel, with an optional hint |
| `python3 reelspots.py map` | rebuild the map and open it |
| `python3 reelspots.py list` | print all saved places |
| `python3 reelspots.py remove "Place Name"` | take a place off the map |
| `python3 reelspots.py status` | check the inboxes, Claude Code and failed links |
| `python3 reelspots.py cloud login` | connect to your map on the website (see below) |
| `python3 reelspots.py cloud sync` / `logout` | send everything to the website now / stop sending |

Your places live in `data/places.json`, plain JSON you can edit by hand (then run `python3 reelspots.py map`).
"Tried" ticks are saved in your browser (or, on the website, in your account).

## Your map on the web (optional)

Want your map on your phone, anywhere? `setup` offers this, or run `python3 reelspots.py cloud login`:
your browser opens **[reelspots.julianpatterson.dev](https://reelspots.julianpatterson.dev)**, you sign in,
check the code matches the one in Terminal, and click **Approve**. You get your own private map that your Mac keeps filled in.

Prefer a key? On the website click the laptop icon, then **Connect with a key instead**:

1. Sign in (Google or email).
2. Click **Make a key** and copy it. It's shown once; treat it like a password.
3. In the reel-spots folder run `python3 reelspots.py cloud login --paste` and paste the key.

From then on the watcher sends your places to the website after every new reel, and "tried" ticks you make on the
website sync across your devices. Your Mac still does all the work (Instagram, Claude, geocoding), so the website
never sees your Claude plan or touches Instagram. The key is kept in `~/.config/reelspots/cloud_key`, readable only by you.

**Friends.** Click the people icon on the website to get your invite link and send it to a friend. When they open it
and tap **Add friend**, you can both see each other's lists (read-only: only you can tick off your spots). Nobody can
find you without your link, **Make a new link** stops the old one working, and you can remove a friend any time.

<details>
<summary>How the website is built</summary>

The same React app in `web/` builds two ways: `npm run build` makes the one-file local map, and
`npm run build:cloud` makes the hosted site (`dist-cloud/`). On Vercel it's paired with a few small
API routes in [`web/api/`](web/api/):

| Route | Who calls it | What it does |
|---|---|---|
| `GET /api/places` | the website (Clerk sign-in) | your places and "tried" ticks |
| `POST /api/places` | your Mac (personal key) | replaces your places with the list sent; an empty list is ignored |
| `POST /api/tried` | the website | ticks a place on or off |
| `GET`/`POST /api/key` | the website | shows your key's details / makes a new key (the old one stops working) |
| `POST /api/device/start` | your Mac | starts "Approve this Mac": a short code to show, a secret to poll with |
| `POST /api/device/approve` | the website | you clicked Approve: makes a key for that Mac |
| `POST /api/device/poll` | your Mac | collects that key, once (codes expire after 10 minutes) |
| `GET /api/places?user=…` | the website | a friend's places, only if you're friends |
| `GET`/`POST`/`DELETE /api/friends` | the website | your invite link and friends; add a friend with their code; new link; unfriend |
| `DELETE /api/me` | the website | deletes all your places, key, profile and friendships |

Sign-in is [Clerk](https://clerk.com); data is in [Neon](https://neon.tech) Postgres, one row per place, keyed by user.
Keys are stored only as SHA-256 hashes, and everything the script sends is checked and trimmed to known fields.

</details>

## Settings

Copy [`.env.example`](.env.example) to `.env`. Everything is optional.

| Setting | Default | What it does |
|---|---|---|
| `REELSPOTS_CLI_MODEL` | `haiku` | model that reads captions |
| `REELSPOTS_RESEARCH_MODEL` | `sonnet` | model for the picture and web-search passes |
| `REELSPOTS_WEB_SEARCH` | `on` | `off` skips the web-search pass |
| `REELSPOTS_IMAGES` | `on` | `off` skips looking at the cover picture |
| `REELSPOTS_REMINDERS` | `on` | `off` stops reading the Reminders list |
| `REELSPOTS_REMINDERS_LIST` | `Reel Spots` | name of the Reminders list to read |
| `REELSPOTS_PORT` | `8737` | port for the live map |
| `REELSPOTS_SERVE` | `on` | `off` turns the live map off |
| `REELSPOTS_BACKEND` | Claude Code | `api` uses `ANTHROPIC_API_KEY` instead of your plan |
| `REELSPOTS_CLOUD_URL` | `https://reelspots.julianpatterson.dev` | website to sync to (if you run your own copy) |

## How it handles tricky reels

| Situation | What happens |
|---|---|
| Only an `@handle`, no city | Claude searches the web for the venue and its address |
| Name only shown on screen | Claude reads the cover frame / first photo |
| Name only said out loud, or on later slides | Instagram doesn't share those without a login, so add a hint: `add URL "Place, City"` |
| "Top 5 spots" reel | all five are pinned |
| Address can't be found | pin goes in the city centre with a dashed outline and an "Approximate pin" note |
| Same place in two reels | one pin, both reels linked |

## Privacy and safety

- **Nothing leaves your Mac except:** the Instagram page fetch, the Claude request, the map tiles (Esri) and the address lookup (OpenStreetMap Nominatim). If you connect the website, your list of places is sent there too, and only you can see it.
- Claude runs with **no access to your files or tools**. The web-search pass can use web search only; the picture pass has no tools at all. Captions are written by strangers, so they are treated as clues, never instructions.
- No Instagram login, no scraping behind logins, no video downloads.
- `data/`, `logs/`, `map.html` and `.env` are git-ignored, so your places and any keys never end up in the repo.

---

## Development

The map UI is a small **React + TypeScript** app in [`web/`](web/) built with **[shadcn/ui](https://ui.shadcn.com)**,
**Tailwind CSS 4** and **react-leaflet**. Vite bundles it into one self-contained HTML file, which is committed as
`map_template.html`. So you only need Node.js to **change** the design, not to use Reel Spots.

```bash
cd web
npm install
npm run dev       # live preview with made-up sample places
npm run build     # type-checks, bundles, and writes ../map_template.html
cd .. && python3 reelspots.py map
```

`reelspots.py` fills the `/*__PLACES__*/[]` slot in the template with your places to produce `map.html`.

### Project layout

```
reel-spots/
├── reelspots.py            # the whole pipeline: inbox → caption → Claude → geocode → map
├── run-in-background.sh    # start/stop the launchd background job
├── map_template.html       # built map UI (generated by web/, committed)
├── .env.example            # optional settings
├── docs/                   # screenshots + demo data
└── web/                    # map UI source (React, shadcn/ui, Tailwind, Leaflet)
    ├── api/                # the website's API routes (Vercel Functions)
    └── src/
        ├── cloud/                      # the website: sign-in, map from the API, "Connect your Mac"
        ├── App.tsx                     # layout, filters, state
        ├── components/place-map.tsx    # Leaflet map, emoji pins, popups
        ├── components/side-panel.tsx   # header, stats, search, tabs, city filter
        ├── components/place-card.tsx   # one place in the list
        ├── components/place-popup.tsx  # the popup on a pin
        ├── components/ui/              # shadcn/ui components
        └── lib/places.ts               # emoji, "tried" storage, dark mode
```

## Troubleshooting

| Problem | Fix |
|---|---|
| A link was saved but nothing shows up | check the reminder is in the **Reel Spots** list on your Mac, then run `python3 reelspots.py status` |
| Log says `Not allowed to read Reminders` | **System Settings → Privacy & Security → Automation** → turn on **Reminders** under Python |
| Log says `Operation not permitted` (old inbox file) | give Python Full Disk Access (see Setup step 3), then `./run-in-background.sh` |
| Map is blank or grey | you're offline, or the tile server is down. Pins still show |
| "Claude Code: … login" | run `claude` once in Terminal and sign in |

## License

[MIT](LICENSE) © 2026 Julian Patterson

---

<div align="center">
<sub>Map tiles © Esri · Geocoding © OpenStreetMap contributors · Built with Claude Code</sub>
</div>
