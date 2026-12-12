# The HUD — Dungeon Crawler Carl Companion App

Real-time multiplayer companion for the official **Dungeon Crawler Carl Roleplaying Game: Royal Court Edition**. Built for Floor 3, The Over City, with Level 10 crawlers.

The GM creates crawlers with the Level 10 Character Wizard, runs encounters with mob stat blocks and the two-action tracker, and controls the dungeon clock, loot, popularity, and announcements. Players see their Health Bar slots, Mana, skills, attacks, gear, Hotlist, and rolls update instantly.

## Quick Start (local dev)

```bash
# 1. Install deps
npm install

# 2. Set up server env
cp server/.env.example server/.env
# Edit server/.env — add DATABASE_URL and JWT_SECRET

# 3. Push DB schema
npm run db:push --workspace=server

# 4. Start server
npm run dev:server

# 5. Start client (new terminal)
npm run dev:client
```

Client runs on http://localhost:5173
Server runs on http://localhost:3001

The client proxies `/api` and `/ws` to `http://localhost:3001` by default. Set `VITE_SERVER_TARGET` if the server is elsewhere.

## First Session

1. Open the app and select **GM Panel Console**, register/log in, and create a campaign.
2. Open the campaign panel and use **+ ADD** to run the Level 10 Character Wizard for each player.
3. Players join with the campaign room PIN or a direct player link.
4. Use **CONTENT** to browse Over City neighbourhoods, quests, mobs, and bosses; **SPAWN** adds a stat block to the active mobs.
5. Use the **dungeon clock** for 30-hour days and floor collapse.
6. Use **RULES** for the official core mechanic, degrees, actions, conditions, rest, advancement, fame, and loot reference.

## Official Rules Layer

Official rules, creation tables, conditions, and content live in `server/src/shared/`. The client imports them through the `@shared` Vite alias.

- `server/src/shared/rules/` — stats, checks, health, combat, advancement, popularity, loot
- `server/src/shared/data/` — conditions, actions, creation tables, race/class catalogue, Over City stat blocks
- `lore/core_rules_reference.md` — concise table reference with page citations
- `lore/floor3_over_city_gm_kit.md` — Floor 3 session kit

## Tests

```bash
npm test --workspace=server
```

## Deployment (Dokploy / VPS)

Uses `docker-compose.yml`. Set `POSTGRES_PASSWORD`, `JWT_SECRET`, and `GM_PIN` in Dokploy env vars. The startup script runs the database cleanup, schema push, and seed automatically.

## Stack

- Client: React + TypeScript + Tailwind + Vite
- Server: Hono + TypeScript + Drizzle ORM + WebSockets
- DB: PostgreSQL
- Hosting: Dokploy (VPS)
