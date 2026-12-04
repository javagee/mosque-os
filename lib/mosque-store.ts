/**
 * Platform-level mosque registry.
 * Stored in Upstash Redis under keys that use NO mosque prefix
 * (this is the shared platform registry, not per-mosque data).
 */

export interface MosqueRecord {
  id: string                // slug, e.g. "al-noor"
  name: string
  name_ar?: string
  district: 'North' | 'East' | 'South' | 'West'
  area?: string
  lat: number
  lng: number
  imara_url?: string        // e.g. "https://alnoor.imara.sg" or the Vercel URL
  paynow_uen?: string
  brevo_from_email?: string
  prayer_method?: string    // AlAdhan method, default "11" (MUIS)
  active: boolean
  plan: 'free' | 'starter' | 'growth'
  created_at: string
  activated_at?: string
}

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

function mosqueKey(id: string) { return `platform:mosque:${id}` }
const MOSQUE_IDS_KEY = 'platform:mosque_ids'

export async function getAllMosques(): Promise<MosqueRecord[]> {
  const r = await getRedis()
  if (!r) return []
  const ids = (await r.get<string[]>(MOSQUE_IDS_KEY)) ?? []
  if (!ids.length) return []
  const records = await Promise.all(ids.map(id => r.get<MosqueRecord>(mosqueKey(id))))
  return records.filter((m): m is MosqueRecord => m !== null)
}

export async function getMosque(id: string): Promise<MosqueRecord | null> {
  const r = await getRedis()
  if (!r) return null
  return r.get<MosqueRecord>(mosqueKey(id))
}

export async function saveMosque(mosque: MosqueRecord): Promise<void> {
  const r = await getRedis()
  if (!r) return
  await r.set(mosqueKey(mosque.id), mosque)
  const ids = (await r.get<string[]>(MOSQUE_IDS_KEY)) ?? []
  if (!ids.includes(mosque.id)) {
    await r.set(MOSQUE_IDS_KEY, [...ids, mosque.id])
  }
}

export async function deleteMosque(id: string): Promise<void> {
  const r = await getRedis()
  if (!r) return
  await r.del(mosqueKey(id))
  const ids = (await r.get<string[]>(MOSQUE_IDS_KEY)) ?? []
  await r.set(MOSQUE_IDS_KEY, ids.filter(i => i !== id))
}

/** Seed the registry from the static mosque list (run once from admin). */
export async function seedFromStaticList(): Promise<number> {
  const { MOSQUES_SG } = await import('@/lib/mosques-sg')
  let count = 0
  for (const m of MOSQUES_SG) {
    const existing = await getMosque(m.id)
    if (!existing) {
      await saveMosque({
        id: m.id,
        name: m.name,
        district: m.district,
        area: m.area,
        lat: m.lat,
        lng: m.lng,
        imara_url: m.imara_url,
        active: !!m.imara_url,
        plan: m.imara_url ? 'starter' : 'free',
        created_at: new Date().toISOString(),
        activated_at: m.imara_url ? new Date().toISOString() : undefined,
      })
      count++
    }
  }
  return count
}
