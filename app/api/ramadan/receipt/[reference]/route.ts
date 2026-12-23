import { NextResponse } from 'next/server'
import { getOrder } from '@/lib/order-store'
import { findSlotByOrderRef } from '@/lib/ramadan-store'
import { generateRamadanReceipt } from '@/lib/receipt-generator'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params
  const year = new Date().getFullYear()

  const order = await getOrder(reference)
  const mosqueId = order?.mosque_id ?? null
  const slot = await findSlotByOrderRef(year, reference, mosqueId)

  if (!order || order.campaign_id !== 'ramadan-slot' || order.status !== 'verified' || !slot?.receipt_ref) {
    return NextResponse.json({ error: 'Receipt not available' }, { status: 404 })
  }

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Mosque'

  const pdfBytes = await generateRamadanReceipt({
    receiptRef: slot.receipt_ref,
    orderRef: reference,
    mosqueName,
    donorName: order.buyer_name,
    donorEmail: order.buyer_email,
    night: slot.night,
    mealType: slot.meal_type,
    amount: slot.amount,
    verifiedAt: slot.sponsored_at ?? order.verified_at ?? new Date().toISOString(),
    anonymous: slot.donor_anonymous ?? false,
  })

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${slot.receipt_ref}.pdf"`,
    },
  })
}
