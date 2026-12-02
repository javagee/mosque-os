import { NextRequest, NextResponse } from 'next/server'
import { getWaqfAsset, saveWaqfAsset, getWaqfShare, saveWaqfShare, saveWaqfTx, generateTxId } from '@/lib/waqf-store'
import type { WaqfTransaction } from '@/types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { share_id } = await req.json()

  const [asset, share] = await Promise.all([getWaqfAsset(id), getWaqfShare(share_id)])
  if (!asset) return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
  if (!share || share.asset_id !== id) return NextResponse.json({ error: 'Share not found' }, { status: 404 })
  if (share.status === 'confirmed') return NextResponse.json({ error: 'Already confirmed' }, { status: 400 })

  const confirmed = { ...share, status: 'confirmed' as const }
  const updatedAsset = { ...asset, principal: asset.principal + share.total }
  const tx: WaqfTransaction = {
    id: generateTxId(),
    asset_id: id,
    type: 'contribution',
    amount: share.total,
    note: `${share.shares} share${share.shares > 1 ? 's' : ''} from ${share.donor_name}`,
    created_at: new Date().toISOString(),
  }

  await Promise.all([saveWaqfShare(confirmed), saveWaqfAsset(updatedAsset), saveWaqfTx(tx)])

  // Notify donor that shares are confirmed
  const BREVO_API_KEY = process.env.BREVO_API_KEY
  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://mosque-os-ai.vercel.app'
  if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10) {
    try {
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' },
          to: [{ email: share.donor_email }],
          subject: `Your Waqf shares are confirmed — ${asset.name}`,
          htmlContent: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:22px;">Shares Registered</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">Your Waqf shares are now recorded in the registry</p>
  </div>
  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${share.donor_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">
    Your <strong>${share.shares} share${share.shares > 1 ? 's' : ''}</strong> in <strong>${asset.name}</strong> have been confirmed and recorded in the Waqf Registry. Your principal is permanently preserved — only returns will be disbursed for charitable purposes.
  </p>
  <div style="margin:20px 0;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0;font-size:14px;color:#666;line-height:1.8;">
      Waqf Programme: <strong style="color:#1A3D2B;">${asset.name}</strong><br/>
      Shares: <strong>${share.shares} × ${new Intl.NumberFormat('en-US',{style:'currency',currency:share.currency,maximumFractionDigits:0}).format(share.unit_price/100)}</strong><br/>
      Total Endowed: <strong>${new Intl.NumberFormat('en-US',{style:'currency',currency:share.currency,maximumFractionDigits:0}).format(share.total/100)}</strong>
    </p>
  </div>
  <p style="color:#555;font-size:13px;line-height:1.6;">
    الْأَصْلُ مَحْفُوظٌ وَالنَّفْعُ جَارٍ — The principal is preserved and the benefit flows.
  </p>
  <a href="${appUrl}/waqf" style="display:inline-block;background:#F0F4F3;color:#1A3D2B;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:13px;border:1px solid #1A3D2B30;">
    View Waqf Portfolio →
  </a>
  <p style="margin-top:20px;font-size:11px;color:#aaa;text-align:center;">${mosqueName} · Powered by Imara</p>
</div>`,
        }),
      })
    } catch (e) {
      console.error('Waqf share confirmed email failed:', e)
    }
  }

  return NextResponse.json(updatedAsset)
}
