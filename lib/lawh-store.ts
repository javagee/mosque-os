import { Redis } from '@upstash/redis'

export type LawhMaterial = { id: string; title: string; type: 'notes' | 'audio' | 'video' | 'link'; url?: string; added_at: string }
export type LawhAttendance = { learner_id: string; learner_name: string; date: string; present: boolean }
export type LawhLearner = { id: string; name: string; email: string; enrolled_at: string }

export type Halaqah = {
  id: string
  name: string
  subject: string
  ustaz: string
  schedule: string
  venue: string
  level: 'Halaqah' | 'Foundational' | 'Madrasah' | 'Advanced'
  learners: LawhLearner[]
  materials: LawhMaterial[]
  attendance: LawhAttendance[]
  created_at: string
  active: boolean
}

function getRedis() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  }
  return null
}

// In-memory fallback for local dev
const mem = new Map<string, Halaqah>()

export async function getAllHalaqah(): Promise<Halaqah[]> {
  const redis = getRedis()
  if (!redis) return Array.from(mem.values())
  const ids = await redis.lrange('lawh:halaqah:all', 0, -1) as string[]
  if (!ids.length) return []
  const items = await Promise.all(ids.map(id => redis.get(`lawh:halaqah:${id}`) as Promise<Halaqah>))
  return items.filter(Boolean)
}

export async function getHalaqah(id: string): Promise<Halaqah | null> {
  const redis = getRedis()
  if (!redis) return mem.get(id) ?? null
  return redis.get(`lawh:halaqah:${id}`) as Promise<Halaqah | null>
}

export async function saveHalaqah(h: Halaqah): Promise<void> {
  const redis = getRedis()
  if (!redis) { mem.set(h.id, h); return }
  const existing = await redis.lrange('lawh:halaqah:all', 0, -1) as string[]
  if (!existing.includes(h.id)) await redis.lpush('lawh:halaqah:all', h.id)
  await redis.set(`lawh:halaqah:${h.id}`, h)
}

export async function updateHalaqah(id: string, patch: Partial<Halaqah>): Promise<Halaqah | null> {
  const h = await getHalaqah(id)
  if (!h) return null
  const updated = { ...h, ...patch }
  await saveHalaqah(updated)
  return updated
}
