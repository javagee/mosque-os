/**
 * Universal Board Engine (UBE) store.
 * Generalises the Ramadan slot engine to any board (Jumaat, ICB, etc.).
 * Existing Ramadan store (lib/ramadan-store.ts) is NOT changed.
 *
 * Key schema: {mp()}board:{boardId}:{cycle}:{suffix}
 *   config                      → BoardConfig
 *   period:{period}:slot_ids    → string[]
 *   slot:{slotId}               → BoardSlot
 *   audit                       → AuditEvent[]
 *   receipt_seq                 → number (INCR)
 */

import type { AuditEvent } from '@/types'
import { tenantPrefix } from '@/lib/tenant-prefix'

// ── UBE Types ─────────────────────────────────────────────────────────────────

export type BoardSlotStatus = 'AVAILABLE' | 'HELD' | 'CLAIMED_PENDING' | 'SPONSORED'
export type BoardActivity = 'JAMUAN' | 'REFRESHMENT' | 'NASI_AMAL' | 'WELFARE' | 'GENERAL'

export const BOARD_ACTIVITY_LABELS: Record<BoardActivity, string> = {
  JAMUAN: 'Jamuan Jumaat',
  REFRESHMENT: 'Refreshment',
  NASI_AMAL: 'Nasi Amal',
  WELFARE: 'Kebajikan',
  GENERAL: 'General Infaq',
}

export interface BoardConfig {
  board_id: string
  cycle: string         // e.g. '2027' (year) for recurring boards
  label?: string        // display label, e.g. '2027 Jumaat Board'
  default_target: number  // cents per period
  period_targets: Record<string, number>  // period → target override
  active: boolean
  start_date?: string   // ISO date of first occurrence
}

export interface BoardSlot {
  id: string
  board_id: string
  cycle: string
  period: string        // ISO date for Jumaat/ICB; night number string for Ramadan
  amount: number        // cents
  activity?: BoardActivity
  status: BoardSlotStatus
  hold_token?: string
  hold_expires_at?: number    // unix timestamp (seconds)
  donor_name?: string
  donor_email?: string
  donor_anonymous?: boolean
  order_reference?: string
  sponsored_at?: string
  receipt_ref?: string
}

export interface BoardPeriodSummary {
  period: string
  target: number
  raised: number
  total_slots: number
  available_slots: number
  status: 'available' | 'partial' | 'sponsored'
}

// ── Redis helpers ─────────────────────────────────────────────────────────────

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

function configKey(prefix: string, b: string, c: string) { return `${prefix}board:${b}:${c}:config` }
function slotKey(prefix: string, b: string, c: string, id: string) { return `${prefix}board:${b}:${c}:slot:${id}` }
function periodIdsKey(prefix: string, b: string, c: string, p: string) { return `${prefix}board:${b}:${c}:period:${p}:slot_ids` }
function auditKey(prefix: string, b: string, c: string) { return `${prefix}board:${b}:${c}:audit` }
function receiptSeqKey(prefix: string, b: string, c: string) { return `${prefix}board:${b}:${c}:receipt_seq` }

// ── In-memory fallback (local dev without Redis) ──────────────────────────────

const memConfigs = new Map<string, BoardConfig>()
const memSlots = new Map<string, BoardSlot>()
const memPeriodIds = new Map<string, string[]>()
const memAudit = new Map<string, AuditEvent[]>()
const memReceiptSeq = new Map<string, number>()

// ── Config ────────────────────────────────────────────────────────────────────

function defaultConfig(boardId: string, cycle: string): BoardConfig {
  return { board_id: boardId, cycle, default_target: 30000, period_targets: {}, active: true }
}

export async function getBoardConfig(boardId: string, cycle: string, tenantId?: string | null): Promise<BoardConfig> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) return (await r.get<BoardConfig>(configKey(p, boardId, cycle))) ?? defaultConfig(boardId, cycle)
  return memConfigs.get(`${boardId}:${cycle}`) ?? defaultConfig(boardId, cycle)
}

export async function saveBoardConfig(config: BoardConfig, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    await r.set(configKey(p, config.board_id, config.cycle), config)
  } else {
    memConfigs.set(`${config.board_id}:${config.cycle}`, config)
  }
}

// ── Slots ─────────────────────────────────────────────────────────────────────

export async function createBoardSlot(slot: BoardSlot, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const { board_id: b, cycle: c, id, period } = slot
  const r = await getRedis()
  if (r) {
    await r.set(slotKey(p, b, c, id), slot)
    const ids = (await r.get<string[]>(periodIdsKey(p, b, c, period))) ?? []
    await r.set(periodIdsKey(p, b, c, period), [...ids, id])
  } else {
    memSlots.set(`${b}:${c}:${id}`, slot)
    const k = `${b}:${c}:${period}`
    memPeriodIds.set(k, [...(memPeriodIds.get(k) ?? []), id])
  }
}

export async function getPeriodSlots(boardId: string, cycle: string, period: string, tenantId?: string | null): Promise<BoardSlot[]> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    const ids = (await r.get<string[]>(periodIdsKey(p, boardId, cycle, period))) ?? []
    if (!ids.length) return []
    const slots = await Promise.all(ids.map(id => r.get<BoardSlot>(slotKey(p, boardId, cycle, id))))
    return slots.filter((s): s is BoardSlot => s !== null)
  }
  const ids = memPeriodIds.get(`${boardId}:${cycle}:${period}`) ?? []
  return ids.map(id => memSlots.get(`${boardId}:${cycle}:${id}`)).filter((s): s is BoardSlot => s !== undefined)
}

export async function getBoardSlot(boardId: string, cycle: string, slotId: string, tenantId?: string | null): Promise<BoardSlot | null> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) return r.get<BoardSlot>(slotKey(p, boardId, cycle, slotId))
  return memSlots.get(`${boardId}:${cycle}:${slotId}`) ?? null
}

// Try current year ± 1 to handle cross-year Fridays without caller knowing the cycle.
export async function findBoardSlot(boardId: string, slotId: string, tenantId?: string | null): Promise<BoardSlot | null> {
  const year = new Date().getFullYear()
  for (const y of [year, year - 1, year + 1]) {
    const slot = await getBoardSlot(boardId, String(y), slotId, tenantId)
    if (slot) return slot
  }
  return null
}

// ── Atomic hold (15-min exclusive reservation) ────────────────────────────────

export async function holdBoardSlotAtomic(
  boardId: string, cycle: string, slotId: string, holdToken: string, tenantId?: string | null,
): Promise<{ holdToken: string; expiresAt: number } | null> {
  const p = tenantPrefix(tenantId)
  const nowSec = Math.floor(Date.now() / 1000)
  const expiresAt = nowSec + 900

  const r = await getRedis()
  if (r) {
    const script = `
      local raw = redis.call('GET', KEYS[1])
      if raw == false then return nil end
      local slot = cjson.decode(raw)
      local now = tonumber(ARGV[1])
      if slot['status'] == 'HELD' and slot['hold_expires_at'] ~= nil then
        if tonumber(slot['hold_expires_at']) < now then
          slot['status'] = 'AVAILABLE'
          slot['hold_token'] = nil
          slot['hold_expires_at'] = nil
        end
      end
      if slot['status'] ~= 'AVAILABLE' then return false end
      slot['status'] = 'HELD'
      slot['hold_token'] = ARGV[2]
      slot['hold_expires_at'] = tonumber(ARGV[3])
      redis.call('SET', KEYS[1], cjson.encode(slot))
      return ARGV[2]
    `
    const result = await r.eval(script, [slotKey(p, boardId, cycle, slotId)], [String(nowSec), holdToken, String(expiresAt)])
    if (!result) return null
    return { holdToken, expiresAt }
  }

  const slot = memSlots.get(`${boardId}:${cycle}:${slotId}`)
  if (!slot) return null
  if (slot.status === 'HELD' && slot.hold_expires_at && slot.hold_expires_at < nowSec) {
    slot.status = 'AVAILABLE'; delete slot.hold_token; delete slot.hold_expires_at
  }
  if (slot.status !== 'AVAILABLE') return null
  slot.status = 'HELD'; slot.hold_token = holdToken; slot.hold_expires_at = expiresAt
  return { holdToken, expiresAt }
}

export async function claimBoardSlot(
  boardId: string, cycle: string, slotId: string,
  holdToken: string, donorName: string, donorEmail: string,
  donorAnonymous: boolean, orderReference: string, tenantId?: string | null,
): Promise<boolean> {
  const p = tenantPrefix(tenantId)
  const nowSec = Math.floor(Date.now() / 1000)
  const r = await getRedis()
  const key = slotKey(p, boardId, cycle, slotId)
  if (r) {
    const slot = await r.get<BoardSlot>(key)
    if (!slot || slot.status !== 'HELD' || slot.hold_token !== holdToken) return false
    if (slot.hold_expires_at && slot.hold_expires_at < nowSec) return false
    await r.set(key, { ...slot, status: 'CLAIMED_PENDING', donor_name: donorName, donor_email: donorEmail, donor_anonymous: donorAnonymous, order_reference: orderReference })
    return true
  }
  const slot = memSlots.get(`${boardId}:${cycle}:${slotId}`)
  if (!slot || slot.status !== 'HELD' || slot.hold_token !== holdToken) return false
  if (slot.hold_expires_at && slot.hold_expires_at < nowSec) return false
  memSlots.set(`${boardId}:${cycle}:${slotId}`, { ...slot, status: 'CLAIMED_PENDING', donor_name: donorName, donor_email: donorEmail, donor_anonymous: donorAnonymous, order_reference: orderReference })
  return true
}

export async function verifyBoardSlot(boardId: string, cycle: string, slotId: string, receiptRef?: string, tenantId?: string | null): Promise<BoardSlot | null> {
  const p = tenantPrefix(tenantId)
  const bookable = ['CLAIMED_PENDING', 'HELD', 'AVAILABLE']
  const r = await getRedis()
  const key = slotKey(p, boardId, cycle, slotId)
  if (r) {
    const slot = await r.get<BoardSlot>(key)
    if (!slot || !bookable.includes(slot.status)) return null
    const updated: BoardSlot = { ...slot, status: 'SPONSORED', sponsored_at: new Date().toISOString(), receipt_ref: receiptRef }
    await r.set(key, updated)
    return updated
  }
  const slot = memSlots.get(`${boardId}:${cycle}:${slotId}`)
  if (!slot || !bookable.includes(slot.status)) return null
  const updated: BoardSlot = { ...slot, status: 'SPONSORED', sponsored_at: new Date().toISOString(), receipt_ref: receiptRef }
  memSlots.set(`${boardId}:${cycle}:${slotId}`, updated)
  return updated
}

export async function expireHeldBoardSlots(boardId: string, cycle: string, periods: string[], tenantId?: string | null): Promise<number> {
  const p = tenantPrefix(tenantId)
  const nowSec = Math.floor(Date.now() / 1000)
  let released = 0
  const r = await getRedis()
  for (const period of periods) {
    const slots = await getPeriodSlots(boardId, cycle, period, tenantId)
    for (const slot of slots) {
      if (slot.status !== 'HELD' || !slot.hold_expires_at || slot.hold_expires_at >= nowSec) continue
      const updated: BoardSlot = { ...slot, status: 'AVAILABLE', hold_token: undefined, hold_expires_at: undefined }
      if (r) await r.set(slotKey(p, boardId, cycle, slot.id), updated)
      else memSlots.set(`${boardId}:${cycle}:${slot.id}`, updated)
      released++
    }
  }
  return released
}

// ── Period summary (for public board display) ─────────────────────────────────

export async function getBoardPeriodSummary(boardId: string, cycle: string, period: string, config: BoardConfig, tenantId?: string | null): Promise<BoardPeriodSummary> {
  const slots = await getPeriodSlots(boardId, cycle, period, tenantId)
  const target = config.period_targets[period] ?? config.default_target
  const raised = slots.filter(s => s.status === 'SPONSORED').reduce((sum, s) => sum + s.amount, 0)
  const available = slots.filter(s => s.status === 'AVAILABLE').length
  const status: BoardPeriodSummary['status'] =
    raised >= target ? 'sponsored' : raised >= target * 0.1 ? 'partial' : 'available'
  return { period, target, raised, total_slots: slots.length, available_slots: available, status }
}

// ── Audit log ─────────────────────────────────────────────────────────────────

export async function appendBoardAuditEvent(boardId: string, cycle: string, event: Omit<AuditEvent, 'id' | 'timestamp'>, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const full: AuditEvent = { id: `AUD-${Math.random().toString(36).slice(2, 10).toUpperCase()}`, timestamp: new Date().toISOString(), ...event }
  const r = await getRedis()
  const key = auditKey(p, boardId, cycle)
  if (r) {
    const existing = (await r.get<AuditEvent[]>(key)) ?? []
    await r.set(key, [...existing, full].slice(-1000))
  } else {
    const mk = `${boardId}:${cycle}`
    memAudit.set(mk, [...(memAudit.get(mk) ?? []), full].slice(-1000))
  }
}

export async function getBoardAuditEvents(boardId: string, cycle: string, tenantId?: string | null): Promise<AuditEvent[]> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) return (await r.get<AuditEvent[]>(auditKey(p, boardId, cycle))) ?? []
  return memAudit.get(`${boardId}:${cycle}`) ?? []
}

// ── Receipt sequence number ───────────────────────────────────────────────────

export async function getNextBoardReceiptNumber(boardId: string, cycle: string, tenantId?: string | null): Promise<string> {
  const p = tenantPrefix(tenantId)
  const rctPrefix = boardId.slice(0, 3).toUpperCase()
  const r = await getRedis()
  let seq: number
  if (r) {
    seq = await r.incr(receiptSeqKey(p, boardId, cycle))
  } else {
    const k = `${boardId}:${cycle}`
    seq = (memReceiptSeq.get(k) ?? 0) + 1
    memReceiptSeq.set(k, seq)
  }
  return `${rctPrefix}-${cycle}-${String(seq).padStart(4, '0')}`
}

// ── Utilities ─────────────────────────────────────────────────────────────────

/** Returns the next N Friday dates as ISO strings, starting from (and including) fromDate. */
export function getUpcomingFridays(count: number, fromDate?: string): string[] {
  const start = fromDate ? new Date(fromDate + 'T00:00:00') : new Date()
  const d = new Date(start)
  // Advance to the next Friday (day 5); if today is Friday, include today
  const dayOfWeek = d.getDay()
  const daysUntilFriday = dayOfWeek <= 5 ? 5 - dayOfWeek : 7 - dayOfWeek + 5
  d.setDate(d.getDate() + daysUntilFriday)
  const result: string[] = []
  for (let i = 0; i < count; i++) {
    result.push(d.toISOString().slice(0, 10))
    d.setDate(d.getDate() + 7)
  }
  return result
}

/** Returns the cycle string for a given ISO date (year of the date). */
export function cycleForDate(date: string): string {
  return date.slice(0, 4)
}

/** Formats an ISO date as "Friday, 27 Dec 2026". */
export function formatFridayDate(iso: string): string {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-SG', {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
  })
}
