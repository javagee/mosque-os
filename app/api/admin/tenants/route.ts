import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { listTenants, createTenant } from '@/lib/tenant-store'

export const dynamic = 'force-dynamic'

function isSuperAdmin(cookie: string | undefined) {
  return cookie === 'superadmin' || cookie === 'authenticated'
}

export async function GET() {
  const jar = await cookies()
  if (!isSuperAdmin(jar.get('admin_auth')?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const tenants = await listTenants()
  return NextResponse.json({ tenants })
}

export async function POST(req: NextRequest) {
  const jar = await cookies()
  if (!isSuperAdmin(jar.get('admin_auth')?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = await req.json()
  const { name, country, plan, status, admin_username, admin_password, modules, address, phone, website, paynow_uen } = body
  if (!name?.trim() || !country || !plan || !admin_username?.trim() || !admin_password?.trim()) {
    return NextResponse.json({ error: 'name, country, plan, admin_username and admin_password are required' }, { status: 400 })
  }
  const tenant = await createTenant({
    name: name.trim(), country, plan, status: status ?? 'pending',
    admin_username: admin_username.trim(), admin_password: admin_password.trim(),
    modules: modules ?? ['finance'], address: address ?? '', phone: phone ?? '',
    website: website ?? '', paynow_uen: paynow_uen ?? '',
  })
  return NextResponse.json({ tenant }, { status: 201 })
}
