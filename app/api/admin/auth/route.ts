import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, clearRateLimit } from '@/lib/rate-limit'
import { findTenantByCredentials } from '@/lib/tenant-store'
import { getSetting } from '@/lib/settings-store'

const COOKIE = 'admin_auth'
const PENDING = 'admin_2fa_pending'
const MAX_AGE = 60 * 60 * 8 // 8 hours

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const rlKey = `admin_auth:${ip}`

  const { limited, remaining } = await checkRateLimit(rlKey)
  if (limited) {
    return NextResponse.json({ error: 'Too many failed attempts. Try again in 15 minutes.' }, { status: 429 })
  }

  const { username, password } = await req.json() as { username: string; password: string }

  // Super admin check (optional — only active when SUPER_ADMIN_USERNAME is set)
  const superUser = process.env.SUPER_ADMIN_USERNAME
  const superPass = process.env.SUPER_ADMIN_PASSWORD
  const isSuperAdmin = !!(superUser && superPass && username === superUser && password === superPass)

  let tenantId: string | null = null
  if (!isSuperAdmin) {
    const validUser = process.env.ADMIN_USERNAME ?? 'admin'
    const validPass = process.env.ADMIN_PASSWORD
    const isEnvAdmin = validPass && username === validUser && password === validPass
    if (!isEnvAdmin) {
      // Fall back to tenant credentials stored in Redis by super admin
      const tenant = await findTenantByCredentials(username, password)
      if (!tenant) {
        return NextResponse.json(
          { error: 'Incorrect username or password', attemptsRemaining: remaining },
          { status: 401 }
        )
      }
      if (tenant.status === 'suspended') {
        return NextResponse.json(
          { error: 'This account has been suspended. Contact IMARA support.' },
          { status: 403 }
        )
      }
      if (tenant.status === 'pending') {
        return NextResponse.json(
          { error: 'Your mosque account is pending approval. Contact IMARA to activate.' },
          { status: 403 }
        )
      }
      tenantId = tenant.id
    }
  }

  await clearRateLimit(rlKey)

  const role = isSuperAdmin ? 'superadmin' : 'authenticated'

  // Check if 2FA is enabled for this admin
  const totpEnabled = await getSetting('totp_enabled', tenantId)
  if (totpEnabled === 'true') {
    // Issue a short-lived pending cookie; frontend will prompt for TOTP code
    const payload = Buffer.from(JSON.stringify({ role, tenantId, issuedAt: Date.now() })).toString('base64')
    const res = NextResponse.json({ success: true, requires_2fa: true })
    res.cookies.set(PENDING, payload, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 10 * 60, // 10 minutes to enter TOTP
      path: '/',
    })
    return res
  }

  const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', maxAge: MAX_AGE, path: '/' }
  const res = NextResponse.json({ success: true, role })
  res.cookies.set(COOKIE, role, cookieOpts)
  if (tenantId) {
    res.cookies.set('admin_tenant_id', tenantId, cookieOpts)
  } else {
    res.cookies.delete('admin_tenant_id')
  }
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ success: true })
  res.cookies.delete(COOKIE)
  res.cookies.delete('admin_tenant_id')
  return res
}
