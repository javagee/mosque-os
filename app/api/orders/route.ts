import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { saveOrder } from '@/lib/order-store'
import type { Order } from '@/types'

function generateReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let ref = 'IMA-'
  for (let i = 0; i < 6; i++) ref += chars[Math.floor(Math.random() * chars.length)]
  return ref
}

export async function POST(req: NextRequest) {
  const { campaign_id, quantity, buyer_name, buyer_email, delivery_address, package_label } = await req.json()

  if (!campaign_id || !buyer_name || !buyer_email) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const campaign = await db.getCampaign(campaign_id)
  if (!campaign || !campaign.active) {
    return NextResponse.json({ error: 'Campaign not found or inactive' }, { status: 404 })
  }

  // For tiered campaigns, derive quantity + unit_price from selected package
  let unit_price = campaign.coupon_price
  let qty = quantity ?? 1
  if (campaign.campaign_type === 'tiered' && package_label && campaign.packages) {
    const pkg = campaign.packages.find(p => p.label === package_label)
    if (!pkg) return NextResponse.json({ error: 'Invalid package' }, { status: 400 })
    unit_price = pkg.amount
    qty = 1
  }

  if (!qty || qty < 1) return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 })

  if (campaign.total_coupons && campaign.coupons_sold + qty > campaign.total_coupons) {
    return NextResponse.json({ error: 'Not enough coupons available' }, { status: 400 })
  }

  const total = unit_price * qty
  const splitPct = campaign.mosque_split_pct ?? 50
  const mosque_portion = Math.floor(total * splitPct / 100)
  const merchant_portion = total - mosque_portion

  // ISO week key for recurring weekly campaigns: YYYY-Www
  let week_key: string | undefined
  if (campaign.campaign_type === 'recurring_weekly') {
    const now = new Date()
    const startOfYear = new Date(now.getFullYear(), 0, 1)
    const week = Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7)
    week_key = `${now.getFullYear()}-W${String(week).padStart(2, '0')}`
  }

  const order: Order = {
    reference: generateReference(),
    campaign_id,
    campaign_name: campaign.name,
    merchant_name: campaign.merchant_name,
    buyer_name: buyer_name.trim(),
    buyer_email: buyer_email.trim().toLowerCase(),
    quantity: qty,
    unit_price,
    total,
    currency: campaign.currency,
    mosque_portion,
    merchant_portion,
    status: 'pending_payment',
    created_at: new Date().toISOString(),
    ...(delivery_address ? { delivery_address: delivery_address.trim() } : {}),
    ...(package_label ? { package_label } : {}),
    ...(week_key ? { week_key } : {}),
  }

  await saveOrder(order)

  return NextResponse.json({ reference: order.reference })
}
