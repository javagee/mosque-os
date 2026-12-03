import { NextRequest, NextResponse } from 'next/server'
import { saveOrder } from '@/lib/order-store'
import type { BasketItem, Order } from '@/types'

export const dynamic = 'force-dynamic'

function generateReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let ref = 'IMA-'
  for (let i = 0; i < 6; i++) ref += chars[Math.floor(Math.random() * chars.length)]
  return ref
}

export async function POST(req: NextRequest) {
  const { buyer_name, buyer_email, items } = await req.json() as {
    buyer_name: string
    buyer_email: string
    items: BasketItem[]
  }

  if (!buyer_name || !buyer_email || !items?.length) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const total = items.reduce((s, i) => s + i.unit_price * i.quantity, 0)
  if (total <= 0) return NextResponse.json({ error: 'Empty basket' }, { status: 400 })

  const order: Order = {
    reference: generateReference(),
    campaign_id: 'basket',
    campaign_name: `Basket — ${items.length} item${items.length > 1 ? 's' : ''}`,
    merchant_name: 'Mosque',
    buyer_name: buyer_name.trim(),
    buyer_email: buyer_email.trim().toLowerCase(),
    quantity: items.reduce((s, i) => s + i.quantity, 0),
    unit_price: total,
    total,
    currency: 'sgd',
    mosque_portion: total,
    merchant_portion: 0,
    status: 'pending_payment',
    created_at: new Date().toISOString(),
    basket_items: items,
  }

  await saveOrder(order)
  return NextResponse.json({ reference: order.reference })
}
