import { WebSocket } from 'ws'
import type { WSMessage, UserRole, AppState } from '../types/index.js'

const SANDBOX_CAMPAIGN_ID = '00000000-0000-0000-0000-000000000000'

const clients = new Set<WebSocket>()

// Track which campaign each socket belongs to
const campaignMap = new Map<WebSocket, string>()

// Track which role each socket has registered as
const roleMap = new Map<WebSocket, UserRole>()

export function addClient(ws: WebSocket, campaignId: string = SANDBOX_CAMPAIGN_ID) {
  clients.add(ws)
  campaignMap.set(ws, campaignId)
  console.log(`[WS] Client connected to campaign: ${campaignId}. Total: ${clients.size}`)
}

export function broadcastPresence(campaignId: string = SANDBOX_CAMPAIGN_ID) {
  const activeCrawlerIds = new Set<string>()
  for (const [ws, role] of roleMap.entries()) {
    const wsCampaignId = campaignMap.get(ws) ?? SANDBOX_CAMPAIGN_ID
    if (wsCampaignId === campaignId && role.startsWith('player:')) {
      activeCrawlerIds.add(role.replace('player:', ''))
    }
  }
  broadcast({ type: 'presence_sync', activeCrawlerIds: Array.from(activeCrawlerIds) }, undefined, campaignId)
}

export function removeClient(ws: WebSocket) {
  clients.delete(ws)
  const campaignId = campaignMap.get(ws) ?? SANDBOX_CAMPAIGN_ID
  campaignMap.delete(ws)
  const hadRole = roleMap.has(ws)
  roleMap.delete(ws)
  console.log(`[WS] Client disconnected. Total: ${clients.size}`)
  if (hadRole) {
    broadcastPresence(campaignId)
  }
}

export function registerRole(ws: WebSocket, role: UserRole) {
  roleMap.set(ws, role)
  const campaignId = campaignMap.get(ws) ?? SANDBOX_CAMPAIGN_ID
  console.log(`[WS] Registered: ${role} on campaign: ${campaignId}`)
  broadcastPresence(campaignId)
}

export function getRole(ws: WebSocket): UserRole | undefined {
  return roleMap.get(ws)
}

/** GM and display clients get the full state; players get only their own secrets. */
export function scopeStateForRole(state: AppState, role?: UserRole): AppState {
  if (role === 'gm' || role === 'display') return state
  const playerId = role?.startsWith('player:') ? role.slice('player:'.length) : null
  return {
    ...state,
    gmLog: [],
    lootQueue: playerId ? state.lootQueue.filter((box) => box.assignedTo === playerId) : [],
    crawlers: state.crawlers.map((crawler) =>
      crawler.id === playerId ? crawler : { ...crawler, notes: '', playerNotes: '' },
    ),
  }
}

export function sendState(ws: WebSocket, state: AppState) {
  if (ws.readyState !== WebSocket.OPEN) return
  const scoped = scopeStateForRole(state, roleMap.get(ws))
  ws.send(JSON.stringify({ type: 'full_state_sync', state: scoped }))
}

/** Broadcast a per-client scoped state so players never receive GM notes or other boxes. */
export function broadcastState(state: AppState, campaignId: string = SANDBOX_CAMPAIGN_ID) {
  for (const client of clients) {
    if (campaignMap.get(client) !== campaignId) continue
    sendState(client, state)
  }
}

export function broadcast(message: WSMessage, exclude?: WebSocket, campaignId: string = SANDBOX_CAMPAIGN_ID) {
  const payload = JSON.stringify(message)
  for (const client of clients) {
    if (client === exclude) continue
    const clientCampaignId = campaignMap.get(client) ?? SANDBOX_CAMPAIGN_ID
    if (clientCampaignId !== campaignId) continue

    if (client.readyState === WebSocket.OPEN) {
      client.send(payload)
    }
  }
}

// Send to a specific role only (gm or player:<charId>) within a campaign
export function sendToRole(role: UserRole, message: WSMessage, campaignId: string = SANDBOX_CAMPAIGN_ID) {
  const payload = JSON.stringify(message)
  for (const [ws, r] of roleMap.entries()) {
    const wsCampaignId = campaignMap.get(ws) ?? SANDBOX_CAMPAIGN_ID
    if (wsCampaignId === campaignId && r === role && ws.readyState === WebSocket.OPEN) {
      ws.send(payload)
    }
  }
}

// Send to GM only within a campaign
export function sendToGM(message: WSMessage, campaignId: string = SANDBOX_CAMPAIGN_ID) {
  sendToRole('gm', message, campaignId)
}
