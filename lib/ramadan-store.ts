import type { RamadanConfig, RamadanNightData, RamadanSponsor, RamadanSlot, AuditEvent } from '@/types'
import { tenantPrefix } from '@/lib/tenant-prefix'

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

// In-memory fallback for local dev
const memConfigs = new Map<number, RamadanConfig>()
const memSponsors = new Map<string, RamadanSponsor[]>()
const memSlots = new Map<string, RamadanSlot>()         // key: "{year}:{slotId}"
const memSlotIds = new Map<string, string[]>()          // key: "{year}:{night}"
const memReceiptSeq = new Map<number, number>()         // key: year
const memAudit = new Map<number, AuditEvent[]>()        // key: year

function nightKey(p: string, year: number, night: number) {
  return `${p}ramadan:${year}:night:${night}:sponsors`
}

function slotKey(p: string, year: number, slotId: string) {
  return `${p}ramadan:${year}:slot:${slotId}`
}

function nightSlotIdsKey(p: string, year: number, night: number) {
  return `${p}ramadan:${year}:night:${night}:slot_ids`
}

function configKey(p: string, year: number) {
  return `${p}ramadan:${year}:config`
}

function auditKey(p: string, year: number) { return `${p}ramadan:${year}:audit` }

function defaultConfig(year: number): RamadanConfig {
  return { year, default_target: 10000, night_targets: {}, night_expenses: {}, active: true }
}

function computeNight(night: number, config: RamadanConfig, sponsors: RamadanSponsor[], slots: RamadanSlot[] = []): RamadanNightData {
  const target = config.night_targets[night] ?? config.default_target
  const sponsorRaised = sponsors.filter(s => s.status === 'confirmed').reduce((s, sp) => s + sp.amount, 0)
  const slotRaised = slots.filter(sl => sl.status === 'SPONSORED').reduce((s, sl) => s + sl.amount, 0)
  const raised = sponsorRaised + slotRaised
  const status: RamadanNightData['status'] =
    raised >= target ? 'sponsored' : raised >= target * 0.1 ? 'partial' : 'available'
  return { night, target, raised, sponsors, status }
}

export async function getRamadanConfig(year: number, tenantId?: string | null): Promise<RamadanConfig> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    const cfg = await r.get<RamadanConfig>(configKey(p, year))
    return cfg ?? defaultConfig(year)
  }
  return memConfigs.get(year) ?? defaultConfig(year)
}

export async function saveRamadanConfig(config: RamadanConfig, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    await r.set(configKey(p, config.year), config)
  } else {
    memConfigs.set(config.year, config)
  }
}

export async function getRamadanNight(year: number, night: number, tenantId?: string | null): Promise<RamadanNightData> {
  const p = tenantPrefix(tenantId)
  const config = await getRamadanConfig(year, tenantId)
  const r = await getRedis()
  let sponsors: RamadanSponsor[] = []
  if (r) {
    sponsors = (await r.get<RamadanSponsor[]>(nightKey(p, year, night))) ?? []
  } else {
    sponsors = memSponsors.get(nightKey(p, year, night)) ?? []
  }
  const slots = await getNightSlots(year, night, tenantId)
  return computeNight(night, config, sponsors, slots)
}

export async function getAllRamadanNights(year: number, tenantId?: string | null): Promise<RamadanNightData[]> {
  const p = tenantPrefix(tenantId)
  const config = await getRamadanConfig(year, tenantId)
  const r = await getRedis()
  const nights = await Promise.all(
    Array.from({ length: 30 }, (_, i) => i + 1).map(async night => {
      let sponsors: RamadanSponsor[] = []
      if (r) {
        sponsors = (await r.get<RamadanSponsor[]>(nightKey(p, year, night))) ?? []
      } else {
        sponsors = memSponsors.get(nightKey(p, year, night)) ?? []
      }
      const slots = await getNightSlots(year, night, tenantId)
      return computeNight(night, config, sponsors, slots)
    })
  )
  return nights
}

export async function addRamadanSponsor(year: number, night: number, sponsor: RamadanSponsor, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  const key = nightKey(p, year, night)
  if (r) {
    const existing = (await r.get<RamadanSponsor[]>(key)) ?? []
    await r.set(key, [...existing, sponsor])
  } else {
    const existing = memSponsors.get(key) ?? []
    memSponsors.set(key, [...existing, sponsor])
  }
}

export async function confirmRamadanSponsor(year: number, night: number, sponsorId: string, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  const key = nightKey(p, year, night)
  if (r) {
    const sponsors = (await r.get<RamadanSponsor[]>(key)) ?? []
    const updated = sponsors.map(s => s.id === sponsorId ? { ...s, status: 'confirmed' as const } : s)
    await r.set(key, updated)
  } else {
    const existing = memSponsors.get(key) ?? []
    memSponsors.set(key, existing.map(s => s.id === sponsorId ? { ...s, status: 'confirmed' as const } : s))
  }
}

export async function findSponsorByOrderRef(year: number, orderReference: string, tenantId?: string | null): Promise<{ night: number; sponsor: RamadanSponsor } | null> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  for (let night = 1; night <= 30; night++) {
    const key = nightKey(p, year, night)
    let sponsors: RamadanSponsor[] = []
    if (r) {
      sponsors = (await r.get<RamadanSponsor[]>(key)) ?? []
    } else {
      sponsors = memSponsors.get(key) ?? []
    }
    const found = sponsors.find(s => s.order_reference === orderReference)
    if (found) return { night, sponsor: found }
  }
  return null
}

// ── Cash Slot functions (Caliph BUMI spec) ───────────────────────────────────

export async function createRamadanSlot(year: number, slot: RamadanSlot, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    await r.set(slotKey(p, year, slot.id), slot)
    const idsKey = nightSlotIdsKey(p, year, slot.night)
    const ids = (await r.get<string[]>(idsKey)) ?? []
    await r.set(idsKey, [...ids, slot.id])
  } else {
    memSlots.set(`${year}:${slot.id}`, slot)
    const k = `${year}:${slot.night}`
    memSlotIds.set(k, [...(memSlotIds.get(k) ?? []), slot.id])
  }
}

export async function getNightSlots(year: number, night: number, tenantId?: string | null): Promise<RamadanSlot[]> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    const ids = (await r.get<string[]>(nightSlotIdsKey(p, year, night))) ?? []
    if (!ids.length) return []
    const slots = await Promise.all(ids.map(id => r.get<RamadanSlot>(slotKey(p, year, id))))
    return slots.filter((s): s is RamadanSlot => s !== null)
  }
  const ids = memSlotIds.get(`${year}:${night}`) ?? []
  return ids.map(id => memSlots.get(`${year}:${id}`)).filter((s): s is RamadanSlot => s !== undefined)
}

export async function getRamadanSlot(year: number, slotId: string, tenantId?: string | null): Promise<RamadanSlot | null> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) return r.get<RamadanSlot>(slotKey(p, year, slotId))
  return memSlots.get(`${year}:${slotId}`) ?? null
}

// Atomically holds a slot for 15 minutes; returns hold token or null if unavailable.
export async function holdSlotAtomic(
  year: number,
  slotId: string,
  holdToken: string,
  tenantId?: string | null,
): Promise<{ holdToken: string; expiresAt: number } | null> {
  const p = tenantPrefix(tenantId)
  const nowSec = Math.floor(Date.now() / 1000)
  const expiresAt = nowSec + 900 // 15 minutes

  const r = await getRedis()
  if (r) {
    // Lua: check AVAILABLE (auto-releasing expired holds), set HELD atomically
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
    const result = await r.eval(script, [slotKey(p, year, slotId)], [String(nowSec), holdToken, String(expiresAt)])
    if (!result) return null
    return { holdToken, expiresAt }
  }

  // In-memory fallback (single-threaded — no race)
  const slot = memSlots.get(`${year}:${slotId}`)
  if (!slot) return null
  if (slot.status === 'HELD' && slot.hold_expires_at && slot.hold_expires_at < nowSec) {
    slot.status = 'AVAILABLE'
    delete slot.hold_token
    delete slot.hold_expires_at
  }
  if (slot.status !== 'AVAILABLE') return null
  slot.status = 'HELD'
  slot.hold_token = holdToken
  slot.hold_expires_at = expiresAt
  return { holdToken, expiresAt }
}

export async function claimSlot(
  year: number,
  slotId: string,
  holdToken: string,
  donorName: string,
  donorEmail: string,
  donorAnonymous: boolean,
  orderReference: string,
  tenantId?: string | null,
): Promise<boolean> {
  const p = tenantPrefix(tenantId)
  const nowSec = Math.floor(Date.now() / 1000)
  const r = await getRedis()
  if (r) {
    const slot = await r.get<RamadanSlot>(slotKey(p, year, slotId))
    if (!slot) return false
    if (slot.status !== 'HELD') return false
    if (slot.hold_token !== holdToken) return false
    if (slot.hold_expires_at && slot.hold_expires_at < nowSec) return false
    await r.set(slotKey(p, year, slotId), {
      ...slot,
      status: 'CLAIMED_PENDING',
      donor_name: donorName,
      donor_email: donorEmail,
      donor_anonymous: donorAnonymous,
      order_reference: orderReference,
    })
    return true
  }
  const slot = memSlots.get(`${year}:${slotId}`)
  if (!slot || slot.status !== 'HELD' || slot.hold_token !== holdToken) return false
  if (slot.hold_expires_at && slot.hold_expires_at < nowSec) return false
  memSlots.set(`${year}:${slotId}`, {
    ...slot,
    status: 'CLAIMED_PENDING',
    donor_name: donorName,
    donor_email: donorEmail,
    donor_anonymous: donorAnonymous,
    order_reference: orderReference,
  })
  return true
}

export async function findSlotByOrderRef(year: number, orderReference: string, tenantId?: string | null): Promise<RamadanSlot | null> {
  for (let night = 1; night <= 30; night++) {
    const slots = await getNightSlots(year, night, tenantId)
    const found = slots.find(s => s.order_reference === orderReference)
    if (found) return found
  }
  return null
}

export async function verifySlot(year: number, slotId: string, receiptRef?: string, tenantId?: string | null): Promise<RamadanSlot | null> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) {
    const slot = await r.get<RamadanSlot>(slotKey(p, year, slotId))
    const bookableStatuses = ['CLAIMED_PENDING', 'HELD', 'AVAILABLE']
    if (!slot || !bookableStatuses.includes(slot.status)) return null
    const updated: RamadanSlot = { ...slot, status: 'SPONSORED', sponsored_at: new Date().toISOString(), receipt_ref: receiptRef }
    await r.set(slotKey(p, year, slotId), updated)
    return updated
  }
  const slot = memSlots.get(`${year}:${slotId}`)
  const bookableStatuses = ['CLAIMED_PENDING', 'HELD', 'AVAILABLE']
  if (!slot || !bookableStatuses.includes(slot.status)) return null
  const updated: RamadanSlot = { ...slot, status: 'SPONSORED', sponsored_at: new Date().toISOString(), receipt_ref: receiptRef }
  memSlots.set(`${year}:${slotId}`, updated)
  return updated
}

export async function expireHeldSlots(year: number, tenantId?: string | null): Promise<number> {
  const p = tenantPrefix(tenantId)
  const nowSec = Math.floor(Date.now() / 1000)
  let released = 0
  const r = await getRedis()
  for (let night = 1; night <= 30; night++) {
    const slots = await getNightSlots(year, night, tenantId)
    for (const slot of slots) {
      if (slot.status !== 'HELD' || !slot.hold_expires_at || slot.hold_expires_at >= nowSec) continue
      const updated: RamadanSlot = { ...slot, status: 'AVAILABLE', hold_token: undefined, hold_expires_at: undefined }
      if (r) await r.set(slotKey(p, year, slot.id), updated)
      else memSlots.set(`${year}:${slot.id}`, updated)
      released++
    }
  }
  return released
}

// ── Receipt sequence number ───────────────────────────────────────────────────

export async function getNextReceiptNumber(year: number, tenantId?: string | null): Promise<string> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  let seq: number
  if (r) {
    seq = await r.incr(`${p}ramadan:${year}:receipt_seq`)
  } else {
    const cur = memReceiptSeq.get(year) ?? 0
    seq = cur + 1
    memReceiptSeq.set(year, seq)
  }
  return `RCP-${year}-${String(seq).padStart(4, '0')}`
}

// ── Audit event log ───────────────────────────────────────────────────────────

export async function appendAuditEvent(year: number, event: Omit<AuditEvent, 'id' | 'timestamp'>, tenantId?: string | null): Promise<void> {
  const p = tenantPrefix(tenantId)
  const full: AuditEvent = {
    id: `AUD-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    ...event,
  }
  const r = await getRedis()
  if (r) {
    // Store as a capped list (last 1000 events)
    const key = auditKey(p, year)
    const existing = (await r.get<AuditEvent[]>(key)) ?? []
    const updated = [...existing, full].slice(-1000)
    await r.set(key, updated)
  } else {
    const existing = memAudit.get(year) ?? []
    memAudit.set(year, [...existing, full].slice(-1000))
  }
}

export async function getAuditEvents(year: number, tenantId?: string | null): Promise<AuditEvent[]> {
  const p = tenantPrefix(tenantId)
  const r = await getRedis()
  if (r) return (await r.get<AuditEvent[]>(auditKey(p, year))) ?? []
  return memAudit.get(year) ?? []
}

// Cross-mosque discovery: query slot availability for any tenant by their Redis prefix.
// mosquePrefix = '' for the platform default mosque, or 'angullia' etc. for named tenants.
export async function getMosqueNightSlotSummary(
  mosquePrefix: string,
  year: number,
  night: number,
): Promise<{ available: number; total: number; amounts: number[] }> {
  const r = await getRedis()
  if (!r) return { available: 0, total: 0, amounts: [] }
  const pfx = mosquePrefix ? `${mosquePrefix}:` : ''
  const ids = (await r.get<string[]>(`${pfx}ramadan:${year}:night:${night}:slot_ids`)) ?? []
  if (!ids.length) return { available: 0, total: 0, amounts: [] }
  const slots = await Promise.all(ids.map(id => r.get<RamadanSlot>(`${pfx}ramadan:${year}:slot:${id}`)))
  const valid = slots.filter((s): s is RamadanSlot => s !== null)
  return {
    available: valid.filter(s => s.status === 'AVAILABLE').length,
    total: valid.length,
    amounts: [...new Set(valid.map(s => s.amount))].sort((a, b) => a - b),
  }
}
