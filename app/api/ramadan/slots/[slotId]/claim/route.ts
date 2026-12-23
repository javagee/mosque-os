import { NextRequest, NextResponse } from 'next/server'
import { getRamadanSlot, claimSlot } from '@/lib/ramadan-store'
import { saveOrder } from '@/lib/order-store'
import { getAdminNotificationEmail } from '@/lib/settings-store'
import type { Order } from '@/types'

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: 0 }).format(amount / 100)
}

export const dynamic = 'force-dynamic'

function generateReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return `IMA-${id}`
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params
  const { hold_token, donor_name, donor_email, donor_anonymous, mosque_id } = await req.json() as {
    hold_token: string
    donor_name: string
    donor_email: string
    donor_anonymous?: boolean
    mosque_id?: string
  }

  if (!hold_token || !donor_name || !donor_email) {
    return NextResponse.json({ error: 'hold_token, donor_name and donor_email are required' }, { status: 400 })
  }

  const mosqueId = mosque_id ?? null
  const year = new Date().getFullYear()
  const slot = await getRamadanSlot(year, slotId, mosqueId)
  if (!slot) return NextResponse.json({ error: 'Slot not found' }, { status: 404 })

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  const reference = generateReference()

  const claimed = await claimSlot(
    year,
    slotId,
    hold_token,
    donor_name.trim(),
    donor_email.trim().toLowerCase(),
    donor_anonymous ?? false,
    reference,
    mosqueId,
  )

  if (!claimed) {
    return NextResponse.json({ error: 'Hold expired or invalid — please try again' }, { status: 409 })
  }

  const order: Order = {
    reference,
    campaign_id: 'ramadan-slot',
    campaign_name: `Ramadan Night ${slot.night} — ${slot.meal_type} Sponsorship`,
    merchant_name: mosqueName,
    buyer_name: donor_name.trim(),
    buyer_email: donor_email.trim().toLowerCase(),
    quantity: 1,
    unit_price: slot.amount,
    total: slot.amount,
    currency: 'sgd',
    mosque_portion: slot.amount,
    merchant_portion: 0,
    ...(mosqueId ? { mosque_id: mosqueId } : {}),
    status: 'pending_payment',
    created_at: new Date().toISOString(),
  }

  await saveOrder(order)

  try {
    const { appendAuditEvent } = await import('@/lib/ramadan-store')
    await appendAuditEvent(year, {
      actor: donor_email.trim().toLowerCase(),
      action: 'slot.claimed',
      entity_type: 'RamadanSlot',
      entity_id: slotId,
      after: { status: 'CLAIMED_PENDING', order_reference: reference },
    }, mosqueId)
  } catch { /* non-fatal */ }

  // Notify admin that a Ramadan slot was claimed and needs payment verification
  const BREVO_API_KEY = process.env.BREVO_API_KEY
  if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10) {
    const adminEmail = await getAdminNotificationEmail(mosqueId)
    if (adminEmail) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
      const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
      const sender = { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' }
      try {
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender,
            to: [{ email: adminEmail }],
            subject: `[Ramadan] Slot claimed — ${reference} · Night ${slot.night} · ${formatCurrency(slot.amount, 'sgd')}`,
            htmlContent: `
<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:20px 24px;margin-bottom:20px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:22px;">Ramadan slot claimed</h1>
  </div>
  <p style="color:#333;font-size:15px;">A donor has claimed a Ramadan slot and completed the PayNow flow. Please verify the transfer in your bank app.</p>
  <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
    <tr><td style="padding:8px 0;color:#888;width:140px;">Reference</td><td style="padding:8px 0;font-family:monospace;font-weight:bold;font-size:16px;color:#1A3D2B;">${reference}</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Amount</td><td style="padding:8px 0;font-weight:bold;">${formatCurrency(slot.amount, 'sgd')}</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Donor</td><td style="padding:8px 0;">${donor_name.trim()} (${donor_email.trim().toLowerCase()})</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Night</td><td style="padding:8px 0;">Night ${slot.night} · ${slot.meal_type}</td></tr>
    <tr><td style="padding:8px 0;color:#888;">Slot ID</td><td style="padding:8px 0;font-family:monospace;">${slotId}</td></tr>
  </table>
  <a href="${appUrl}/admin/ramadan" style="display:inline-block;background:#1A3D2B;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:14px;">
    Verify in Admin →
  </a>
</div>`,
          }),
        })
      } catch (e) {
        console.error('Admin Ramadan slot notification failed:', e)
      }
    }
  }

  return NextResponse.json({ order_reference: reference, slot_id: slotId, amount: slot.amount })
}
