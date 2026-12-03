import { NextRequest, NextResponse } from 'next/server'
import { getAllOrders } from '@/lib/order-store'

export const dynamic = 'force-dynamic'

// SYS-002: check how many verified orders exist for a given package label
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const label = req.nextUrl.searchParams.get('label')
  if (!label) return NextResponse.json({ count: 0 })

  const allOrders = await getAllOrders()
  const count = allOrders.filter(
    o => o.campaign_id === id && o.package_label === label && o.status === 'verified'
  ).length

  return NextResponse.json({ count })
}
