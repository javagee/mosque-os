import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { getAllOrders } from '@/lib/order-store'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const cookieStore = await cookies()
  const authCookie = cookieStore.get(`merchant_campaign_auth_${id}`)
  if (!authCookie?.value) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const [campaign, allOrders, redeemedCoupons] = await Promise.all([
    db.getCampaign(id),
    getAllOrders(),
    db.getRedeemedCoupons(),
  ])

  if (!campaign) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })

  const campaignOrders = allOrders.filter(o => o.campaign_id === id && o.status === 'verified')
  const coupons_sold = campaignOrders.reduce((s, o) => s + o.quantity, 0)
  const total_revenue = campaignOrders.reduce((s, o) => s + o.total, 0)
  const mosque_portion = campaignOrders.reduce((s, o) => s + o.mosque_portion, 0)
  const merchant_portion = campaignOrders.reduce((s, o) => s + o.merchant_portion, 0)
  const coupons_redeemed = redeemedCoupons.filter(c => c.campaign_id === id).length

  return NextResponse.json({ coupons_sold, coupons_redeemed, total_revenue, mosque_portion, merchant_portion })
}
