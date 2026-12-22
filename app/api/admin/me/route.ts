import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getTenant } from '@/lib/tenant-store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const jar = await cookies()
  const role = jar.get('admin_auth')?.value ?? null
  if (!role) return NextResponse.json({ role: null }, { status: 401 })

  const tenantId = jar.get('admin_tenant_id')?.value ?? null
  if (!tenantId) return NextResponse.json({ role })

  const tenant = await getTenant(tenantId)
  if (!tenant) return NextResponse.json({ role })

  return NextResponse.json({
    role,
    tenantId,
    mosqueName: tenant.name,
    enabledModules: tenant.modules,
  })
}
