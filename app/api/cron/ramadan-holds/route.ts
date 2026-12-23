import { NextRequest, NextResponse } from 'next/server'
import { expireHeldSlots } from '@/lib/ramadan-store'
import { listTenants } from '@/lib/tenant-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const year = new Date().getFullYear()
  const tenants = await listTenants()
  const results: Record<string, number> = {}

  // Main mosque namespace (tenantId = null)
  results['__main__'] = await expireHeldSlots(year, null)

  // Each tenant namespace
  for (const tenant of tenants) {
    results[tenant.id] = await expireHeldSlots(year, tenant.id)
  }

  const totalReleased = Object.values(results).reduce((s, n) => s + n, 0)
  console.log(`[cron] expireHeldSlots ${year}: released ${totalReleased} across ${tenants.length + 1} namespaces`)
  return NextResponse.json({ ok: true, released: totalReleased, year, results })
}
