import { NextRequest, NextResponse } from 'next/server'
import { getOrder, saveOrder } from '@/lib/order-store'
import { db } from '@/lib/db'
import type { CouponInsert } from '@/lib/db/types'

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(amount / 100)
}

function generateToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let token = ''
  for (let i = 0; i < 12; i++) {
    if (i === 4 || i === 8) token += '-'
    token += chars[Math.floor(Math.random() * chars.length)]
  }
  return token
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  const { reference } = await params
  const order = await getOrder(reference)
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  if (order.status !== 'pending_verification') {
    return NextResponse.json({ error: 'Order is not awaiting verification' }, { status: 400 })
  }

  // Generate tokens and create coupons now that payment is confirmed
  const tokens: string[] = []
  for (let i = 0; i < order.quantity; i++) tokens.push(generateToken())

  try {
    const campaign = await db.getCampaign(order.campaign_id)
    if (campaign) {
      const inserts: CouponInsert[] = tokens.map((token, i) => ({
        token,
        serial_number: `${order.reference}-${String(i + 1).padStart(2, '0')}`,
        campaign_id: order.campaign_id,
        buyer_name: order.buyer_name,
        buyer_email: order.buyer_email,
        stripe_session_id: order.reference,
        status: 'active' as const,
      }))
      await db.createCoupons(inserts, campaign)
      await db.updateCampaignSoldCount(order.campaign_id, order.quantity)
      // SYS-004: for tiered campaigns, increment slots_sponsored on the matching package
      if (campaign.campaign_type === 'tiered' && order.package_label && campaign.packages) {
        const updatedPackages = campaign.packages.map(p =>
          p.label === order.package_label
            ? { ...p, slots_sponsored: (p.slots_sponsored ?? 0) + 1 }
            : p
        )
        await db.updateCampaign(order.campaign_id, { packages: updatedPackages })
      }
      // ARCH-002: increment annual transaction count
      try {
        const { incrementTransactionCount } = await import('@/lib/settings-store')
        await incrementTransactionCount()
      } catch { /* non-fatal */ }
    }
  } catch (e) {
    console.error('Failed to create coupons after verification:', e)
  }

  // Save verified status + tokens to order so resend endpoint can find them
  const updated = { ...order, status: 'verified' as const, verified_at: new Date().toISOString(), coupon_tokens: tokens }
  await saveOrder(updated)
  // Remove from tenant-scoped pending queue too (mirrors the dual-write in confirm)
  if (order.mosque_id) await saveOrder(updated, order.mosque_id)

  // SYS-005: for basket orders, increment sold count for each campaign item
  if (order.campaign_id === 'basket' && order.basket_items?.length) {
    for (const item of order.basket_items) {
      try {
        await db.updateCampaignSoldCount(item.campaign_id, item.quantity)
        // increment slots_sponsored for tiered basket items
        const c = await db.getCampaign(item.campaign_id)
        if (c?.campaign_type === 'tiered' && item.package_label && c.packages) {
          const updatedPkgs = c.packages.map(p =>
            p.label === item.package_label ? { ...p, slots_sponsored: (p.slots_sponsored ?? 0) + item.quantity } : p
          )
          await db.updateCampaign(item.campaign_id, { packages: updatedPkgs })
        }
      } catch (e) {
        console.error(`Basket item counter update failed for campaign ${item.campaign_id}:`, e)
      }
    }
    try {
      const { incrementTransactionCount } = await import('@/lib/settings-store')
      await incrementTransactionCount()
    } catch { /* non-fatal */ }

    // Send basket order confirmation email with coupon QR links
    const BREVO_BASKET = process.env.BREVO_API_KEY
    const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
    if (BREVO_BASKET && !BREVO_BASKET.includes('REPLACE_ME') && BREVO_BASKET.length > 10) {
      try {
        const itemRows = (order.basket_items ?? []).map(item =>
          `<tr><td style="padding:6px 0;font-size:13px;color:#333;">${item.campaign_name ?? item.campaign_id}</td><td style="padding:6px 0;font-size:13px;color:#333;text-align:right;">${item.quantity} × ${formatCurrency(item.unit_price, order.currency)}</td></tr>`
        ).join('')
        const basketVoucherLinks = tokens.map((t, i) =>
          `<div style="margin:12px 0;padding:16px;background:#F0F7F3;border-radius:12px;border:1px solid #1A3D2B20;">
            <p style="margin:0 0 4px;font-size:12px;color:#666;">Coupon ${i + 1} of ${tokens.length}</p>
            <p style="margin:0;font-family:monospace;font-size:18px;font-weight:bold;color:#1A3D2B;letter-spacing:2px;">${t}</p>
            <a href="${appUrl}/coupons/${t}" style="display:inline-block;margin-top:10px;padding:10px 20px;background:#1A3D2B;color:white;text-decoration:none;border-radius:8px;font-size:13px;font-weight:bold;">
              View coupon &amp; QR code →
            </a>
            <p style="margin:6px 0 0;font-size:11px;color:#aaa;">Show this QR at the merchant to redeem</p>
          </div>`
        ).join('')
        const emailRes = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': BREVO_BASKET, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender: { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' },
            to: [{ email: order.buyer_email }],
            subject: `Your e-coupons from ${mosqueName} (${order.reference})`,
            htmlContent: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:24px;">Your e-coupons are ready</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">Payment verified — show these at the outlet</p>
  </div>
  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${order.buyer_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">Your payment of <strong>${formatCurrency(order.total, order.currency)}</strong> has been confirmed. Here are your coupons:</p>
  <div style="margin:20px 0;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:#1A3D2B;">Order Summary</p>
    <table style="width:100%;border-collapse:collapse;">${itemRows}</table>
    <p style="margin:8px 0 0;font-size:13px;color:#666;">Reference: <strong>${order.reference}</strong></p>
  </div>
  ${basketVoucherLinks}
  <p style="margin-top:20px;font-size:11px;color:#aaa;text-align:center;">${mosqueName} · Powered by Imara</p>
</div>`,
          }),
        })
        if (!emailRes.ok) {
          const errBody = await emailRes.text()
          console.error(`Basket voucher email FAILED for ${order.reference} → ${order.buyer_email} | HTTP ${emailRes.status} | ${errBody}`)
        } else {
          console.log(`Basket voucher email sent for ${order.reference} → ${order.buyer_email}`)
        }
      } catch (e) {
        console.error('Basket order confirmation email failed:', e)
      }
    }

    return NextResponse.json({ success: true })
  }

  // If this is a Ramadan cash slot order, mark slot SPONSORED and email donor
  if (order.campaign_id === 'ramadan-slot') {
    let slot: Awaited<ReturnType<typeof import('@/lib/ramadan-store').findSlotByOrderRef>> = null
    let receiptRef = ''
    try {
      const { findSlotByOrderRef, verifySlot: verifyRamadanSlot, getNextReceiptNumber } = await import('@/lib/ramadan-store')
      const year = new Date().getFullYear()
      const mosqueId = order.mosque_id ?? null
      slot = await findSlotByOrderRef(year, order.reference, mosqueId)
      receiptRef = await getNextReceiptNumber(year, mosqueId)
      if (slot) await verifyRamadanSlot(year, slot.id, receiptRef, mosqueId)
    } catch (e) {
      console.error('Failed to mark Ramadan slot as sponsored:', e)
    }

    // Audit log
    try {
      const { appendAuditEvent } = await import('@/lib/ramadan-store')
      await appendAuditEvent(new Date().getFullYear(), {
        actor: 'admin',
        action: 'slot.verified',
        entity_type: 'RamadanSlot',
        entity_id: slot?.id ?? order.reference,
        after: { status: 'SPONSORED', order_reference: order.reference },
        note: `Payment verified for ${order.buyer_name}`,
      }, order.mosque_id ?? null)
    } catch (e) {
      console.error('Audit log failed:', e)
    }

    const BREVO_API_KEY = process.env.BREVO_API_KEY
    const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
    if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10) {
      const sender = { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' }
      // Generate PDF receipt
      let pdfAttachment: { name: string; content: string; type: string } | undefined
      try {
        const { generateRamadanReceipt } = await import('@/lib/receipt-generator')
        const pdfBytes = await generateRamadanReceipt({
          receiptRef,
          orderRef: order.reference,
          mosqueName,
          donorName: order.buyer_name,
          donorEmail: order.buyer_email,
          night: slot?.night ?? 0,
          mealType: slot?.meal_type ?? 'GENERAL',
          amount: order.total,
          verifiedAt: new Date().toISOString(),
          anonymous: slot?.donor_anonymous ?? false,
        })
        pdfAttachment = {
          name: `${receiptRef}.pdf`,
          content: Buffer.from(pdfBytes).toString('base64'),
          type: 'application/pdf',
        }
      } catch (e) {
        console.error('PDF receipt generation failed:', e)
      }

      try {
        const emailRes = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender,
            to: [{ email: order.buyer_email }],
            subject: `JazakAllah Khayran — your Ramadan sponsorship is confirmed (${order.reference})`,
            attachment: pdfAttachment ? [pdfAttachment] : undefined,
            htmlContent: `
<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:26px;">JazakAllah Khayran</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">Your Ramadan sponsorship is confirmed</p>
  </div>
  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${order.buyer_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">
    Your payment of <strong>${formatCurrency(order.total, order.currency)}</strong> for
    <strong>${order.campaign_name}</strong> has been verified by the mosque.
    Your name will appear on the Ramadan board.
    ${pdfAttachment ? 'Your receipt is attached to this email.' : ''}
  </p>
  <div style="margin:20px 0;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0;font-size:14px;color:#666;line-height:1.8;">
      Receipt: <strong style="color:#1A3D2B;">${receiptRef}</strong><br/>
      Reference: <strong style="color:#1A3D2B;">${order.reference}</strong><br/>
      Amount: <strong>${formatCurrency(order.total, order.currency)}</strong><br/>
      May Allah accept your generosity and bless you abundantly.
    </p>
  </div>
  <a href="${appUrl}/ramadan/status/${order.reference}" style="display:inline-block;background:#F0F4F3;color:#1A3D2B;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:13px;border:1px solid #1A3D2B30;">
    View sponsorship status →
  </a>
  <p style="margin-top:20px;font-size:11px;color:#aaa;text-align:center;">This is not a tax-deduction receipt. ${mosqueName} · Powered by Imara</p>
</div>`,
          }),
        })
        if (!emailRes.ok) {
          const errBody = await emailRes.text()
          console.error(`Ramadan slot confirmation email FAILED for ${order.reference} → ${order.buyer_email} | HTTP ${emailRes.status} | ${errBody}`)
        } else {
          console.log(`Ramadan slot confirmation email sent for ${order.reference} → ${order.buyer_email}`)
        }
      } catch (e) {
        console.error('Ramadan slot confirmation email failed:', e)
      }
    }
    return NextResponse.json({ success: true })
  }

  // If this is a Ramadan sadaqah order, confirm the sponsor
  if (order.campaign_id === 'ramadan') {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
      await fetch(`${appUrl}/api/ramadan/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: order.reference, mosque_id: order.mosque_id ?? undefined }),
      })
    } catch (e) {
      console.error('Failed to confirm Ramadan sponsor:', e)
    }
    return NextResponse.json({ success: true })
  }

  // If this is a Qurbani order, confirm the qurbani order
  if (order.campaign_id?.startsWith('qurbani:')) {
    let animalLabel = ''
    let niyyahLine = ''
    try {
      const { getAllQurbaniOrders, saveQurbaniOrder } = await import('@/lib/qurbani-store')
      const allOrders = await getAllQurbaniOrders()
      const qOrder = allOrders.find(o => o.order_reference === order.reference)
      if (qOrder) {
        animalLabel = qOrder.animal_label
        niyyahLine = qOrder.niyyah + (qOrder.niyyah_name ? ` — ${qOrder.niyyah_name}` : '')
        await saveQurbaniOrder({ ...qOrder, status: 'confirmed' })
      }
    } catch (e) {
      console.error('Failed to confirm Qurbani order:', e)
    }

    // Send payment confirmation email to donor
    const BREVO_API_KEY = process.env.BREVO_API_KEY
    const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
    if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10 && animalLabel) {
      try {
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender: { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' },
            to: [{ email: order.buyer_email }],
            subject: `Qurbani payment confirmed — ${order.reference}`,
            htmlContent: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:24px;">JazakAllah Khayran</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">Your Qurbani payment is confirmed</p>
  </div>
  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${order.buyer_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">
    Your payment of <strong>${formatCurrency(order.total, order.currency)}</strong> for <strong>${order.campaign_name}</strong> has been verified.
    We will notify you as the Qurbani progresses.
  </p>
  <div style="margin:20px 0;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0;font-size:14px;color:#666;line-height:1.8;">
      Reference: <strong style="color:#1A3D2B;">${order.reference}</strong><br/>
      Animal: <strong>${animalLabel}</strong><br/>
      Niyyah: <strong style="text-transform:capitalize;">${niyyahLine}</strong><br/>
      Amount: <strong>${formatCurrency(order.total, order.currency)}</strong>
    </p>
  </div>
  <a href="${appUrl}/qurbani/track" style="display:inline-block;background:#1A3D2B;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:13px;">
    Track Your Qurbani →
  </a>
  <p style="margin-top:20px;font-size:11px;color:#aaa;text-align:center;">${mosqueName} · Powered by Imara</p>
</div>`,
          }),
        })
      } catch (e) {
        console.error('Qurbani confirmation email failed:', e)
      }
    }
    return NextResponse.json({ success: true })
  }

  // If this is a Waqf subscription order, skip coupon generation and send waqf-specific email
  if (order.campaign_id?.startsWith('waqf:')) {
    const updatedWaqf = { ...order, status: 'verified' as const, verified_at: new Date().toISOString() }
    await saveOrder(updatedWaqf)

    const BREVO_API_KEY_WAQF = process.env.BREVO_API_KEY
    const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
    if (BREVO_API_KEY_WAQF && !BREVO_API_KEY_WAQF.includes('REPLACE_ME') && BREVO_API_KEY_WAQF.length > 10) {
      try {
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': BREVO_API_KEY_WAQF, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender: { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' },
            to: [{ email: order.buyer_email }],
            subject: `Waqf subscription payment received — ${order.reference}`,
            htmlContent: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:24px;">JazakAllah Khayran</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">Your Waqf payment has been received</p>
  </div>
  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${order.buyer_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">
    Your payment of <strong>${formatCurrency(order.total, order.currency)}</strong> for <strong>${order.campaign_name}</strong> has been verified.
    The mosque will register your shares in the Waqf Registry shortly and confirm by email.
  </p>
  <div style="margin:20px 0;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0;font-size:14px;color:#666;line-height:1.8;">
      Reference: <strong style="color:#1A3D2B;">${order.reference}</strong><br/>
      Shares: <strong>${order.quantity}</strong><br/>
      Amount: <strong>${formatCurrency(order.total, order.currency)}</strong>
    </p>
  </div>
  <a href="${appUrl}/waqf" style="display:inline-block;background:#F0F4F3;color:#1A3D2B;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:13px;border:1px solid #1A3D2B30;">
    View Waqf Portfolio →
  </a>
  <p style="margin-top:20px;font-size:11px;color:#aaa;text-align:center;">${mosqueName} · Powered by Imara</p>
</div>`,
          }),
        })
      } catch (e) {
        console.error('Waqf payment email failed:', e)
      }
    }
    return NextResponse.json({ success: true })
  }

  // Send voucher email to buyer
  const BREVO_API_KEY = process.env.BREVO_API_KEY
  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'

  if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10) {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
      const sender = { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'imara-admin@caliphbumi.com' }
      const voucherLinks = tokens
        .map((t, i) => `<div style="margin:12px 0;padding:16px;background:#F0F7F3;border-radius:12px;border:1px solid #1A3D2B20;">
          <p style="margin:0 0 4px;font-size:12px;color:#666;">Coupon ${i + 1} of ${order.quantity}</p>
          <p style="margin:0;font-family:monospace;font-size:18px;font-weight:bold;color:#1A3D2B;letter-spacing:2px;">${t}</p>
          <p style="margin:6px 0 0;font-size:12px;color:#888;">Valid at: ${order.merchant_name}</p>
          <a href="${appUrl}/coupons/${t}" style="display:inline-block;margin-top:10px;padding:10px 20px;background:#1A3D2B;color:white;text-decoration:none;border-radius:8px;font-size:13px;font-weight:bold;">
            View coupon &amp; QR code →
          </a>
          <p style="margin:6px 0 0;font-size:11px;color:#aaa;">Show this QR at the merchant — they will scan it to redeem</p>
        </div>`)
        .join('')

      const emailRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender,
          to: [{ email: order.buyer_email }],
          subject: `Your ${order.campaign_name} e-coupon from ${mosqueName}`,
          htmlContent: `
<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:20px;font-weight:bold;margin:0 0 8px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:28px;">Your e-coupon is ready</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">Payment verified — show this at the outlet</p>
  </div>

  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${order.buyer_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">
    Your payment has been verified. Here ${order.quantity > 1 ? 'are' : 'is'} your
    ${order.quantity} × <strong>${order.campaign_name}</strong> coupon${order.quantity > 1 ? 's' : ''}
    (${formatCurrency(order.unit_price, order.currency)} each).
    Show the code${order.quantity > 1 ? 's' : ''} at <strong>${order.merchant_name}</strong> to redeem.
  </p>

  ${voucherLinks}

  <div style="margin-top:20px;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0;font-size:13px;color:#666;line-height:1.6;">
      Order reference: <strong>${order.reference}</strong><br/>
      Questions? Reply to this email.
    </p>
  </div>

  <p style="margin-top:20px;font-size:12px;color:#aaa;text-align:center;">
    ${mosqueName} · Powered by Imara
  </p>
</div>`,
        }),
      })
      if (!emailRes.ok) {
        const errBody = await emailRes.text()
        console.error(`Voucher email FAILED for ${order.reference} → ${order.buyer_email} | HTTP ${emailRes.status} | ${errBody}`)
      } else {
        console.log(`Voucher email sent for ${order.reference} → ${order.buyer_email}`)
      }
    } catch (e) {
      console.error('Voucher email send failed:', e)
    }
  }

  return NextResponse.json({ success: true })
}
