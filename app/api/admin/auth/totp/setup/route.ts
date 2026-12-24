import { NextRequest, NextResponse } from 'next/server'
import { getSetting, setSetting, deleteSetting } from '@/lib/settings-store'
import { getAdminTenantId } from '@/lib/tenant-scope'
import { generateSecret, totpVerify } from '@/lib/totp'
import QRCode from 'qrcode'

export const dynamic = 'force-dynamic'

function isAuthed(req: NextRequest) {
  return !!req.cookies.get('admin_auth')?.value
}

// GET — generate a new TOTP secret + QR code for setup
export async function GET(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const tenantId = await getAdminTenantId()

  const enabled = await getSetting('totp_enabled', tenantId)
  if (enabled === 'true') return NextResponse.json({ already_enabled: true })

  const secret = generateSecret()
  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Imara Admin'
  const label = encodeURIComponent(`${mosqueName} Admin`)
  const issuer = encodeURIComponent('Imara')
  const otpauth = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`
  const qrDataUrl = await QRCode.toDataURL(otpauth)

  await setSetting('totp_secret_pending', secret, tenantId)
  return NextResponse.json({ secret, qr: qrDataUrl })
}

// POST — verify the code and activate 2FA
export async function POST(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const tenantId = await getAdminTenantId()

  const { code } = await req.json() as { code: string }
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'Enter the 6-digit code from your authenticator app' }, { status: 400 })
  }

  const secret = await getSetting('totp_secret_pending', tenantId)
  if (!secret) return NextResponse.json({ error: 'No pending setup — start setup again' }, { status: 400 })

  if (!totpVerify(code, secret)) {
    return NextResponse.json({ error: 'Incorrect code — open your authenticator app and try again' }, { status: 400 })
  }

  await Promise.all([
    setSetting('totp_secret', secret, tenantId),
    setSetting('totp_enabled', 'true', tenantId),
    deleteSetting('totp_secret_pending', tenantId),
  ])
  return NextResponse.json({ success: true })
}

// DELETE — disable 2FA (requires current code to confirm)
export async function DELETE(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const tenantId = await getAdminTenantId()

  const { code } = await req.json() as { code: string }
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'Confirm with your current authenticator code to disable 2FA' }, { status: 400 })
  }

  const secret = await getSetting('totp_secret', tenantId)
  if (!secret) return NextResponse.json({ error: '2FA not enabled' }, { status: 400 })

  if (!totpVerify(code, secret)) {
    return NextResponse.json({ error: 'Incorrect code' }, { status: 401 })
  }

  await Promise.all([
    deleteSetting('totp_secret', tenantId),
    deleteSetting('totp_enabled', tenantId),
  ])
  return NextResponse.json({ success: true })
}
