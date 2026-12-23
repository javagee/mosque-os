import type { Order } from '@/types'
import { tenantPrefix } from '@/lib/tenant-prefix'

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

// In-memory fallback for local dev (Supabase mode)
const mem = new Map<string, Order>()

export async function saveOrder(order: Order, tenantId?: string | null): Promise<void> {
  const r = await getRedis()
  if (r) {
    const p = tenantPrefix(tenantId)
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

export async function getOrder(reference: string, tenantId?: string | null): Promise<Order | null> {
  const r = await getRedis()
  if (r) {
    return await r.get<Order>(`${tenantPrefix(tenantId)}order:${reference}`)
  }
  return mem.get(reference) ?? null
}

export async function getPendingOrders(tenantId?: string | null): Promise<Order[]> {
  const r = await getRedis()
  if (r) {
    const p = tenantPrefix(tenantId)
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

export async function getVerifiedOrders(tenantId?: string | null): Promise<Order[]> {
  const all = await getAllOrders(tenantId)
  return all.filter(o => o.status === 'verified')
}

export async function getAllOrders(tenantId?: string | null): Promise<Order[]> {
  const r = await getRedis()
  if (r) {
    const p = tenantPrefix(tenantId)
    const refs = await r.smembers(`${p}orders:all`)
    if (!refs.length) return []
    const orders = await Promise.all(refs.map(ref => r.get<Order>(`${p}order:${ref}`)))
    return orders
      .filter((o): o is Order => o !== null)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
  return [...mem.values()].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
}
