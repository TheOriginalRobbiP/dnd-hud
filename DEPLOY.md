# The HUD — Deployment

Official Dungeon Crawler Carl RPG (Royal Court Edition) build. No homebrew content.

## Stack
- Client: React + Vite → nginx static + WS proxy (port 3000)
- Server: Hono + WebSockets on port 3001
- DB: Postgres 16 (volume: `hud_pgdata`)

## Deploy to VPS via Dokploy

### 1. Push to GitHub
```
git push origin main
```

### 2. Dokploy app
- Type: Docker Compose
- Source: GitHub → TheOriginalRobbiP/dnd-hud
- Compose file: `docker-compose.yml`
- Build path: `/` (root)

### 3. Environment variables
Set these in Dokploy → Environment:
```
POSTGRES_PASSWORD=<strong-password>
JWT_SECRET=<long-random-string>
# optional
GM_PIN=<4-digit-pin>
```
`DATABASE_URL` is derived automatically by the compose file.

### 4. Domains
- Add `dnd.rjp.digital` → container: `dndhud-app-ml4rtv-client`, port: `80`, HTTPS on.

### 5. First deploy
The startup script runs:
1. `dist/db/reset.js` — one-time legacy cleanup. If the old `characters` table is
   present, it drops the legacy tables and wipes campaigns/crawlers. GM accounts in
   `users` are preserved.
2. `drizzle-kit push` — creates the official schema:
   `users`, `campaigns`, `crawlers`, `floor_state`, `loot_boxes`, `gm_log`,
   `session_snapshots`.
3. Starts the server.

There is no automatic content seed. After the deploy:
1. Log in as GM.
2. Create a campaign (DCC preset).
3. Open the campaign panel and press **START SESSION**.
4. Use **+ ADD CRAWLER** to run the Level 10 intake.

The **CLOCK** tab contains copyable player-lobby and display-feed links.

### 6. Verify
- `https://dnd.rjp.digital` → PIN join screen / GM login
- GM → campaign → **START SESSION** → **+ ADD CRAWLER**
- Player link → PLAYER slot → crawler → HUD
- GM damage/heal → player Health Bar updates
- **CONTENT** → spawn an Over City mob → **ROSTER** mob tracker updates
- **ENCOUNTERS** → load a story seed → save it → spawn → **COMBAT** roll initiative
- `/display?campaignId=<id>` → TV roster feed

## Accessibility
Every screen has an **Aa** button in its header (the display feed has a floating one
in the corner). It controls:

- **Text size**: Normal, Large, or XL. This scales the whole interface, not just labels.
- **High contrast**: near-white secondary text and brighter borders.
- **Reduce motion**: disables pulses and transitions. The interface also respects
  the operating system's reduced-motion setting automatically.

Settings are stored per browser, so the GM, a player, and the TV can each choose
their own. The display feed also accepts URL parameters:

```
/display?slug=my-campaign&text=large&contrast=high
```

Lost Health Bar slots show a diagonal stripe as well as a colour change, so the
bar does not rely on colour alone.

## Backups
The in-app **SAVE SNAPSHOT** button stores a session snapshot in Postgres, but that is
not a full database backup. Back up the Postgres volume before major changes.

From the VPS / Dokploy terminal:
```
# dump
docker compose -p dndhud-app-ml4rtv -f docker-compose.yml exec -T db \
  pg_dump -U hud -d the_hud > the_hud_$(date +%F).sql

# restore (replace the database contents)
cat the_hud_2026-12-12.sql | \
  docker compose -p dndhud-app-ml4rtv -f docker-compose.yml exec -T db \
  psql -U hud -d the_hud
```

Also take a Dokploy volume snapshot of `hud_pgdata` before schema changes or a
large content update.

## Local dev
```
# terminal 1
DATABASE_URL=postgresql://hud:hudpass@localhost:5432/the_hud npm run dev:server

# terminal 2
npm run dev:client
```
- Client: http://localhost:5173
- Server: http://localhost:3001

## Shared rules
`server/src/shared` is the canonical rules engine. The client uses a vendored copy
in `client/src/shared` so the Docker client build is self-contained.

```
npm run sync:shared    # copy server/src/shared -> client/src/shared
npm run check:shared   # fail if the two copies differ
```
