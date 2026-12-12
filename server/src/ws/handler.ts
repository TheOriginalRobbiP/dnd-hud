import { WebSocket } from 'ws'
import type { IncomingMessage } from 'http'
import type { WSMessage } from '../types/index.js'
import { addClient, removeClient, broadcast, registerRole, sendToRole, sendToGM } from './broadcast.js'
import { getFullState, applyMessage } from '../db/state.js'

const SANDBOX_CAMPAIGN_ID = '00000000-0000-0000-0000-000000000000'

export function handleWsConnection(ws: WebSocket, req?: IncomingMessage) {
  const url = new URL(req?.url ?? '', 'http://localhost')
  const campaignId = url.searchParams.get('campaignId') || SANDBOX_CAMPAIGN_ID

  addClient(ws, campaignId)

  // Send full state immediately on connect, scoped to this campaign.
  getFullState(campaignId)
    .then((state) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'full_state_sync', state }))
      }
    })
    .catch((err) => console.error('[WS] Failed to send full state:', err))

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString()) as WSMessage

      if (message.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }))
        return
      }

      if (message.type === 'register') {
        registerRole(ws, message.role)
        return
      }

      if (message.type === 'full_state_sync_request') {
        const state = await getFullState(campaignId)
        // Broadcast so edits made through the REST API also reach every client.
        broadcast({ type: 'full_state_sync', state } as any, undefined, campaignId)
        return
      }

      if (message.type === 'direct_message') {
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

      if (message.type === 'play_sound') {
        broadcast(message, ws, campaignId)
        return
      }

      await applyMessage(message, campaignId)

      // The server is authoritative: every mutation results in a fresh sync.
      const freshState = await getFullState(campaignId)
      broadcast({ type: 'full_state_sync', state: freshState } as any, undefined, campaignId)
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
