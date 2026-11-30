import type { Order } from '@/types'

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

// In-memory fallback for local dev (Supabase mode)
const mem = new Map<string, Order>()

// Empty when MOSQUE_ID unset — backward compatible with existing data
function mp() { return process.env.MOSQUE_ID ? `${process.env.MOSQUE_ID}:` : '' }

export async function saveOrder(order: Order): Promise<void> {
  const r = await getRedis()
  if (r) {
    const p = mp()
    await r.set(`${p}order:${order.reference}`, order)
    await r.sadd(`${p}orders:all`, order.reference)
    if (order.status === 'pending_verification') {
      await r.sadd(`${p}orders:pending_verification`, order.reference)
    }
    if (order.status === 'verified' || order.status === 'cancelled') {
      await r.srem(`${p}orders:pending_verification`, order.reference)
    }
  } else {
    mem.set(order.reference, order)
  }
}

export async function getOrder(reference: string): Promise<Order | null> {
  const r = await getRedis()
  if (r) {
    return await r.get<Order>(`${mp()}order:${reference}`)
  }
  return mem.get(reference) ?? null
}

export async function getPendingOrders(): Promise<Order[]> {
  const r = await getRedis()
  if (r) {
    const p = mp()
    const refs = await r.smembers(`${p}orders:pending_verification`)
    if (!refs.length) return []
    const orders = await Promise.all(refs.map(ref => r.get<Order>(`${p}order:${ref}`)))
    return orders
      .filter((o): o is Order => o !== null)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
  return [...mem.values()]
    .filter(o => o.status === 'pending_verification')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
}

export async function getVerifiedOrders(): Promise<Order[]> {
  const all = await getAllOrders()
  return all.filter(o => o.status === 'verified')
}

export async function getAllOrders(): Promise<Order[]> {
  const r = await getRedis()
  if (r) {
    const p = mp()
    const refs = await r.smembers(`${p}orders:all`)
    if (!refs.length) return []
    const orders = await Promise.all(refs.map(ref => r.get<Order>(`${p}order:${ref}`)))
    return orders
      .filter((o): o is Order => o !== null)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
  return [...mem.values()].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
}
