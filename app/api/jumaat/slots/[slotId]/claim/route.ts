import { NextRequest, NextResponse } from 'next/server'
import { findBoardSlot, claimBoardSlot, appendBoardAuditEvent, BOARD_ACTIVITY_LABELS } from '@/lib/board-store'
import { saveOrder } from '@/lib/order-store'
import { getAdminNotificationEmail } from '@/lib/settings-store'
import type { Order } from '@/types'

export const dynamic = 'force-dynamic'

function generateReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return `JUM-${id}`
}

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params
  const { hold_token, donor_name, donor_email, donor_anonymous } = await req.json() as {
    hold_token: string
    donor_name: string
    donor_email: string
    donor_anonymous?: boolean
  }

  if (!hold_token || !donor_name || !donor_email) {
    return NextResponse.json({ error: 'hold_token, donor_name and donor_email are required' }, { status: 400 })
  }

  const slot = await findBoardSlot('jumaat', slotId)
  if (!slot) return NextResponse.json({ error: 'Slot not found' }, { status: 404 })

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  const reference = generateReference()
  const activityLabel = slot.activity ? BOARD_ACTIVITY_LABELS[slot.activity] : 'Jumaat Sponsorship'

  const claimed = await claimBoardSlot(
    'jumaat', slot.cycle, slotId,
    hold_token,
    donor_name.trim(),
    donor_email.trim().toLowerCase(),
    donor_anonymous ?? false,
    reference,
  )

  if (!claimed) {
    return NextResponse.json({ error: 'Hold expired or invalid — please select the slot again' }, { status: 409 })
  }

  const order: Order = {
    reference,
    campaign_id: 'jumaat-slot',
    campaign_name: `Jumaat Board — ${activityLabel} · ${slot.period}`,
    merchant_name: mosqueName,
    buyer_name: donor_name.trim(),
    buyer_email: donor_email.trim().toLowerCase(),
    quantity: 1,
    unit_price: slot.amount,
    total: slot.amount,
    currency: 'sgd',
    mosque_portion: slot.amount,
    merchant_portion: 0,
    status: 'pending_payment',
    created_at: new Date().toISOString(),
  }

  await saveOrder(order)

  appendBoardAuditEvent('jumaat', slot.cycle, {
    actor: donor_email.trim().toLowerCase(),
    action: 'slot.claimed',
    entity_type: 'BoardSlot',
    entity_id: slotId,
    after: { status: 'CLAIMED_PENDING', order_reference: reference },
  }).catch(() => {})

  // Notify admin
  const BREVO_API_KEY = process.env.BREVO_API_KEY
  if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10) {
    const adminEmail = await getAdminNotificationEmail().catch(() => null)
    if (adminEmail) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
      const sender = { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' }
      fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender,
          to: [{ email: adminEmail }],
          subject: `[Jumaat] Slot claimed — ${reference} · ${activityLabel} · ${sgd(slot.amount)}`,
          htmlContent: `
<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:20px 24px;margin-bottom:20px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:22px;">Jumaat slot claimed</h1>
  </div>
  <p style="color:#333;font-size:15px;">A donor has claimed a Jumaat slot. Please verify the PayNow transfer in your bank app.</p>
  <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
    <tr><td style="padding:8px 0;color:#888;width:120px;">Reference</td><td style="padding:8px 0;font-family:monospace;font-weight:bold;color:#1A3D2B;">${reference}</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Amount</td><td style="padding:8px 0;font-weight:bold;">${sgd(slot.amount)}</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Donor</td><td style="padding:8px 0;">${donor_name.trim()} (${donor_email.trim()})</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Activity</td><td style="padding:8px 0;">${activityLabel}</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Date</td><td style="padding:8px 0;">${slot.period}</td></tr>
  </table>
  <a href="${appUrl}/admin/jumaat" style="display:inline-block;background:#1A3D2B;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:14px;">Verify in Admin →</a>
</div>`,
        }),
      }).catch(() => {})
    }
  }

  return NextResponse.json({ order_reference: reference, slot_id: slotId, amount: slot.amount })
}
