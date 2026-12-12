import { WebSocket } from 'ws'
import type { IncomingMessage } from 'http'
import { and, eq } from 'drizzle-orm'
import type { WSMessage } from '../types/index.js'
import {
  addClient,
  removeClient,
  broadcast,
  broadcastState,
  registerRole,
  sendToRole,
  sendToGM,
  getRole,
  sendState,
} from './broadcast.js'
import { getFullState, applyMessage } from '../db/state.js'
import { authenticateToken } from '../utils/auth.js'
import { db } from '../db/client.js'
import { crawlers } from '../db/schema.js'

const SANDBOX_CAMPAIGN_ID = '00000000-0000-0000-0000-000000000000'

/**
 * Messages that only an authenticated GM may send. Player self-service
 * messages (items, gear, rests, skill marks, checks) are intentionally absent.
 */
const GM_ONLY = new Set<WSMessage['type']>([
  'announcement',
  'play_sound',
  'hb_damage',
  'hb_heal',
  'health_set',
  'death',
  'revive',
  'condition_add',
  'level_up',
  'two_hours_pass',
  'end_of_floor',
  'party_rest',
  'popularity_update',
  'notes_update',
  'loot_assign',
  'loot_authorise',
  'grant_item',
  'mob_add',
  'mobs_add',
  'mob_remove',
  'mob_damage',
  'mob_heal',
  'combat_update',
  'combat_end_round',
  'clock_update',
  'session_start',
  'session_stop',
  'session_reset',
  'session_snapshot_save',
  'session_snapshot_load',
  'achievement_unlock',
  'sponsor_set',
  'check_request',
])

function reject(ws: WebSocket, text: string) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'system_alert', text }))
  }
}

export function handleWsConnection(ws: WebSocket, req?: IncomingMessage) {
  const url = new URL(req?.url ?? '', 'http://localhost')
  const campaignId = url.searchParams.get('campaignId') || SANDBOX_CAMPAIGN_ID

  addClient(ws, campaignId)

  // Unregistered clients get the public-safe lobby state.
  getFullState(campaignId)
    .then((state) => sendState(ws, state))
    .catch((err) => console.error('[WS] Failed to send full state:', err))

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString()) as WSMessage

      if (message.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }))
        return
      }

      if (message.type === 'register') {
        if (message.role === 'gm') {
          const gmId = await authenticateToken(message.token)
          if (!gmId) {
            reject(ws, 'GM authentication failed. Please log in again.')
            return
          }
        } else if (message.role.startsWith('player:')) {
          const charId = message.role.slice('player:'.length)
          const [crawler] = await db
            .select({ id: crawlers.id })
            .from(crawlers)
            .where(and(eq(crawlers.id, charId), eq(crawlers.campaignId, campaignId)))
            .limit(1)
          if (!crawler) {
            reject(ws, 'That crawler does not belong to this campaign.')
            return
          }
        }

        registerRole(ws, message.role)
        const state = await getFullState(campaignId)
        sendState(ws, state)
        return
      }

      const role = getRole(ws)

      if (GM_ONLY.has(message.type) && role !== 'gm') {
        reject(ws, 'GM action rejected: you are not authenticated as the Game Master.')
        return
      }

      const charId = (message as any).charId
      if (role?.startsWith('player:') && charId && charId !== role.slice('player:'.length)) {
        reject(ws, 'Action rejected: you can only act for your own crawler.')
        return
      }

      if (message.type === 'direct_message') {
        // Never trust a client-supplied sender identity.
        if (role?.startsWith('player:')) {
          (message as any).fromCharId = role.slice('player:'.length)
        } else if (role === 'gm') {
          (message as any).fromCharId = 'gm'
        }
        const { toCharId } = message
        if (toCharId === 'gm') {
          sendToGM(message, campaignId)
        } else if (toCharId === 'all') {
          broadcast(message, undefined, campaignId)
        } else {
          sendToRole(`player:${toCharId}`, message, campaignId)
        }
        return
      }

      if (message.type === 'check_request') {
        // Targeted: only the requested crawler's player sees the prompt.
        sendToRole(`player:${message.request.charId}`, message, campaignId)
        return
      }

      if (message.type === 'play_sound') {
        broadcast(message, ws, campaignId)
        return
      }

      if (message.type === 'full_state_sync_request') {
        const state = await getFullState(campaignId)
        broadcastState(state, campaignId)
        return
      }

      await applyMessage(message, campaignId)

      if (message.type === 'announcement') {
        // The state sync carries the log entry; this carries the toast.
        broadcast(message, ws, campaignId)
      } else if (message.type === 'two_hours_pass') {
        broadcast({ type: 'announcement', label: 'SYSTEM', text: 'Two hours pass. The dungeon clock advances, and every active crawler gains a Level.' }, undefined, campaignId)
      } else if (message.type === 'end_of_floor') {
        broadcast({ type: 'announcement', label: 'SYSTEM', text: 'End of floor. Skill advancement checks are complete.' }, undefined, campaignId)
      } else if (message.type === 'party_rest') {
        broadcast({ type: 'announcement', label: 'SYSTEM', text: 'The party rests. Health Bars and Mana are restored.' }, undefined, campaignId)
      }

      const freshState = await getFullState(campaignId)
      broadcastState(freshState, campaignId)
    } catch (err) {
      console.error('[WS] Message error:', err)
    }
  })

  ws.on('close', () => {
    removeClient(ws)
  })

  ws.on('error', (err) => {
    console.error('[WS] Socket error:', err)
    removeClient(ws)
  })
}
