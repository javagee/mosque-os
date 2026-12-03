import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllOrders } from '@/lib/order-store'

export const dynamic = 'force-dynamic'

function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

function nextFriday(now: Date): string {
  const d = new Date(now)
  const daysUntilFri = (5 - d.getDay() + 7) % 7 || 7
  d.setDate(d.getDate() + daysUntilFri)
  return d.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const campaign = await db.getCampaign(id)
  if (!campaign || campaign.campaign_type !== 'recurring_weekly') {
    return NextResponse.json({ error: 'Not a recurring weekly campaign' }, { status: 400 })
  }

  const now = new Date()
  const weekKey = isoWeekKey(now)

  const allOrders = await getAllOrders()
  const thisWeekOrders = allOrders.filter(
    o => o.campaign_id === id && o.status === 'verified' && o.week_key === weekKey
  )

  const raised = thisWeekOrders.reduce((s, o) => s + o.total, 0)
  const target = campaign.weekly_target ?? 60000  // default $600
  const sponsors = thisWeekOrders.map(o => ({ name: o.buyer_name, amount: o.total, ref: o.reference }))

  return NextResponse.json({
    week_key: weekKey,
    raised,
    target,
    pct: Math.min(100, Math.round((raised / target) * 100)),
    sponsors,
    next_friday: nextFriday(now),
    fully_sponsored: raised >= target,
  })
}
