import { NextRequest, NextResponse } from 'next/server'
import { dbFor } from '@/lib/db'
import type { CampaignInsertData } from '@/lib/db/types'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const tenantId = await getAdminTenantId()
  const scopedDb = dbFor(tenantId)
  const { id } = await params
  const updates = await req.json() as Partial<CampaignInsertData>

  // SYS-003: guard against decreasing target below already-raised amount
  if (updates.total_coupons !== undefined || updates.campaign_target !== undefined) {
    const existing = await scopedDb.getCampaign(id)
    if (existing) {
      const alreadyRaised = existing.campaign_type === 'tiered'
        ? (existing.packages ?? []).reduce((s, p) => s + (p.slots_sponsored ?? 0) * p.amount, 0)
        : existing.coupons_sold * existing.coupon_price

      if (updates.campaign_target !== undefined && updates.campaign_target < alreadyRaised) {
        return NextResponse.json(
          { error: `Target cannot be less than already raised amount (${alreadyRaised} cents)` },
          { status: 400 }
        )
      }

      if (updates.total_coupons !== undefined) {
        const newTargetCents = updates.total_coupons * (updates.coupon_price ?? existing.coupon_price)
        if (newTargetCents < alreadyRaised) {
          return NextResponse.json(
            { error: `Capacity cannot be reduced below already sold amount (${existing.coupons_sold} sold)` },
            { status: 400 }
          )
        }
      }
    }
  }

  const updated = await scopedDb.updateCampaign(id, updates)
  if (!updated) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
  return NextResponse.json(updated)
}
