import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getTenant, updateTenant, deleteTenant } from '@/lib/tenant-store'

export const dynamic = 'force-dynamic'

function isSuperAdmin(cookie: string | undefined) {
  return cookie === 'superadmin' || cookie === 'authenticated'
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const jar = await cookies()
  if (!isSuperAdmin(jar.get('admin_auth')?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const tenant = await getTenant(id)
  if (!tenant) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ tenant })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const jar = await cookies()
  if (!isSuperAdmin(jar.get('admin_auth')?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const body = await req.json()
  const tenant = await updateTenant(id, body)
  if (!tenant) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ tenant })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const jar = await cookies()
  if (!isSuperAdmin(jar.get('admin_auth')?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  await deleteTenant(id)
  return NextResponse.json({ success: true })
}
