import { NextRequest, NextResponse } from 'next/server'
import { getSetting } from '@/lib/settings-store'
import { totpVerify } from '@/lib/totp'

export const dynamic = 'force-dynamic'

const COOKIE = 'admin_auth'
const PENDING = 'admin_2fa_pending'
const MAX_AGE = 60 * 60 * 8

export async function POST(req: NextRequest) {
  const pendingCookie = req.cookies.get(PENDING)?.value
  if (!pendingCookie) {
    return NextResponse.json({ error: 'No pending 2FA session' }, { status: 401 })
  }

  let role: string, tenantId: string | null
  try {
    const parsed = JSON.parse(Buffer.from(pendingCookie, 'base64').toString())
    role = parsed.role
    tenantId = parsed.tenantId ?? null
    if (Date.now() - parsed.issuedAt > 10 * 60 * 1000) throw new Error('expired')
  } catch {
    return NextResponse.json({ error: 'Session expired — please log in again' }, { status: 401 })
  }

  const { code } = await req.json() as { code: string }
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'Enter the 6-digit code from your authenticator app' }, { status: 400 })
  }

  const secret = await getSetting('totp_secret', tenantId)
  if (!secret) {
    return NextResponse.json({ error: '2FA not configured' }, { status: 400 })
  }

  if (!totpVerify(code, secret)) {
    return NextResponse.json({ error: 'Incorrect code — try again' }, { status: 401 })
  }

  const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', maxAge: MAX_AGE, path: '/' }
  const res = NextResponse.json({ success: true, role })
  res.cookies.set(COOKIE, role, cookieOpts)
  if (tenantId) res.cookies.set('admin_tenant_id', tenantId, cookieOpts)
  else res.cookies.delete('admin_tenant_id')
  res.cookies.delete(PENDING)
  return res
}
