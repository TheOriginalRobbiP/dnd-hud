import { describe, it, expect, vi, beforeEach } from 'vitest'
import { charactersRouter } from './characters.js'
import { db } from '../db/client.js'

// Mock the database client
vi.mock('../db/client.js', () => {
  const mockDb: any = {
    select: vi.fn(),
    from: vi.fn(),
    where: vi.fn(),
    insert: vi.fn(),
    values: vi.fn(),
    returning: vi.fn(),
  }

  mockDb.select.mockImplementation(() => mockDb)
  mockDb.from.mockImplementation(() => mockDb)
  mockDb.where.mockImplementation(() => Promise.resolve([]))
  mockDb.insert.mockImplementation(() => mockDb)
  mockDb.values.mockImplementation(() => mockDb)
  mockDb.returning.mockImplementation(() => Promise.resolve([{ id: 'new-character' }]))

  return { db: mockDb }
})

describe('Characters Router Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(db as any).where.mockImplementation(() => Promise.resolve([]))
    ;(db as any).returning.mockImplementation(() => Promise.resolve([{ id: 'new-character' }]))
  })

  it('persists the campaignId and auto-assigns the first free slot', async () => {
    const res = await charactersRouter.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: '11111111-1111-1111-1111-111111111111',
        crawlerName: 'TEST CRAWLER',
        playerName: 'Player',
      }),
    })

    expect(res.status).toBe(201)
    expect((db as any).values).toHaveBeenCalledWith(
      expect.objectContaining({
        campaignId: '11111111-1111-1111-1111-111111111111',
        slot: 1,
      }),
    )
  })

  it('uses the next free slot when lower slots are occupied', async () => {
    ;(db as any).where.mockImplementation(() => Promise.resolve([{ slot: 1 }, { slot: 2 }]))

    const res = await charactersRouter.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: '11111111-1111-1111-1111-111111111111',
        crawlerName: 'SECOND CRAWLER',
        playerName: 'Player',
      }),
    })

    expect(res.status).toBe(201)
    expect((db as any).values).toHaveBeenCalledWith(expect.objectContaining({ slot: 3 }))
  })

  it('respects an explicitly supplied slot', async () => {
    const res = await charactersRouter.request('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: '11111111-1111-1111-1111-111111111111',
        crawlerName: 'SLOTTED CRAWLER',
        playerName: 'Player',
        slot: 4,
      }),
    })

    expect(res.status).toBe(201)
    expect((db as any).values).toHaveBeenCalledWith(expect.objectContaining({ slot: 4 }))
  })
})
