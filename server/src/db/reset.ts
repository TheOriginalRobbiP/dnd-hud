import { Pool } from 'pg'
import * as dotenv from 'dotenv'

dotenv.config()

/**
 * One-time legacy cleanup.
 *
 * The official-only app uses a clean schema (crawlers, floor_state, loot_boxes,
 * gm_log, session_snapshots). The previous app used characters/floor_plans/items/
 * mob_templates. On the first official deploy we drop the legacy tables and wipe
 * campaigns/crawlers; on later boots this script is a no-op.
 */
async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    const legacy = await pool.query(`SELECT to_regclass('public.characters') AS table_name`)
    if (!legacy.rows[0]?.table_name) {
      console.log('[reset] Official schema already in place — nothing to wipe.')
      return
    }

    console.log('[reset] Legacy schema detected. Dropping legacy tables and wiping campaigns/crawlers...')
    await pool.query(`
      DROP TABLE IF EXISTS
        floor_plans,
        floor_rooms,
        room_connections,
        items,
        mob_templates,
        characters,
        crawlers,
        loot_boxes,
        gm_log,
        floor_state,
        session_snapshots,
        campaigns
      CASCADE
    `)
    console.log('[reset] Legacy tables dropped. GM accounts in "users" are preserved.')
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error('[reset] Failed:', error)
  process.exit(1)
})
