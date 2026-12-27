/**
 * One-time migration: re-index global-namespace orders into tenant namespaces.
 *
 * Before the fix in commit 5694479, orders with mosque_id were saved only in
 * the global Redis namespace. Admin pending queues query tenant-scoped keys,
 * so those orders were invisible to mosque admins and the Verify button appeared
 * broken.
 *
 * This script:
 *   1. Reads every order from the global `orders:all` set.
 *   2. For each order that has a mosque_id:
 *      - Writes the order object at  t:{mosque_id}:order:{reference}
 *      - Adds the reference to       t:{mosque_id}:orders:all
 *      - If status is pending_verification, also adds to
 *                                     t:{mosque_id}:orders:pending_verification
 *   3. Prints a summary.
 *
 * Run with:
 *   npx tsx scripts/migrate-orders-tenant-index.ts
 *
 * Requires UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN in .env.local
 */

import { config } from 'dotenv'
import { resolve } from 'path'

config({ path: resolve(process.cwd(), '.env.local') })

import { Redis } from '@upstash/redis'
import type { Order } from '../types'

const url   = process.env.UPSTASH_REDIS_REST_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN

if (!url || !token) {
  console.error('Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN in .env.local')
  process.exit(1)
}

const r = new Redis({ url, token })

async function main() {
  // Collect refs from BOTH global namespace variants
  // (some envs use a MOSQUE_ID prefix, others use bare keys)
  const globalRefs = await r.smembers<string[]>('orders:all')
  const mosqueEnvPrefix = process.env.MOSQUE_ID ? `${process.env.MOSQUE_ID}:` : null
  const envPrefixedRefs = mosqueEnvPrefix
    ? await r.smembers<string[]>(`${mosqueEnvPrefix}orders:all`)
    : []

  const allRefs = [...new Set([...globalRefs, ...envPrefixedRefs])]
  console.log(`Found ${allRefs.length} order ref(s) in global namespace(s).`)

  if (!allRefs.length) {
    console.log('Nothing to migrate.')
    return
  }

  // Fetch all order objects (try global key first, then env-prefix key)
  const orders: Order[] = []
  for (const ref of allRefs) {
    let order = await r.get<Order>(`order:${ref}`)
    if (!order && mosqueEnvPrefix) {
      order = await r.get<Order>(`${mosqueEnvPrefix}order:${ref}`)
    }
    if (order) orders.push(order)
  }

  console.log(`Fetched ${orders.length} order object(s).`)

  const withMosqueId = orders.filter(o => !!o.mosque_id)
  console.log(`${withMosqueId.length} order(s) have a mosque_id and need tenant indexing.`)

  let indexed = 0
  let pendingIndexed = 0
  let skipped = 0

  for (const order of withMosqueId) {
    const p = `t:${order.mosque_id}:`

    // Check if already indexed to avoid redundant writes
    const alreadyInAll = await r.sismember(`${p}orders:all`, order.reference)
    if (alreadyInAll) {
      console.log(`  SKIP ${order.reference} (${order.mosque_id}) — already in tenant index`)
      skipped++
      continue
    }

    // Write order object to tenant namespace
    await r.set(`${p}order:${order.reference}`, order)
    await r.sadd(`${p}orders:all`, order.reference)

    if (order.status === 'pending_verification') {
      await r.sadd(`${p}orders:pending_verification`, order.reference)
      console.log(`  INDEXED+PENDING ${order.reference} → ${order.mosque_id} (${order.buyer_name}, ${order.status})`)
      pendingIndexed++
    } else {
      console.log(`  INDEXED ${order.reference} → ${order.mosque_id} (${order.buyer_name}, ${order.status})`)
    }

    indexed++
  }

  console.log('\n--- Migration complete ---')
  console.log(`  Indexed:         ${indexed}`)
  console.log(`  Pending queued:  ${pendingIndexed}  ← these will now appear in admin verify queue`)
  console.log(`  Already done:    ${skipped}`)
  console.log(`  No mosque_id:    ${orders.length - withMosqueId.length}  (global-only orders, no action needed)`)
}

main().catch(err => {
  console.error('Migration failed:', err)
  process.exit(1)
})
