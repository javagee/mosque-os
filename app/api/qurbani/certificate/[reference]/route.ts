import { NextResponse } from 'next/server'
import { getAllQurbaniOrders } from '@/lib/qurbani-store'
import { generateQurbaniCertificate } from '@/lib/receipt-generator'

export const dynamic = 'force-dynamic'

const ELIGIBLE = ['distributed', 'certificate_issued', 'financially_settled', 'closed']

export async function GET(_req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params

  const all = await getAllQurbaniOrders()
  const order = all.find(o => o.id === reference || o.order_reference === reference)

  if (!order || !ELIGIBLE.includes(order.status)) {
    return NextResponse.json({ error: 'Certificate not available' }, { status: 404 })
  }

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Mosque'

  const pdfBytes = await generateQurbaniCertificate({
    orderRef: order.order_reference,
    mosqueName,
    donorName: order.donor_name,
    animalLabel: order.animal_label,
    niyyah: order.niyyah,
    niyyahName: order.niyyah_name,
    amount: order.amount,
    currency: order.currency,
    certDate: order.slaughter_date ?? new Date().toISOString().split('T')[0],
    slaughterLocation: order.slaughter_location,
    partnerName: order.partner_name,
    halalCertRef: order.halal_cert_ref,
  })

  const filename = `qurbani-certificate-${order.order_reference}.pdf`
  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
    },
  })
}
