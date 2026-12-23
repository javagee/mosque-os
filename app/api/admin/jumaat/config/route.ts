import { NextRequest, NextResponse } from 'next/server'
import { getBoardConfig, saveBoardConfig } from '@/lib/board-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

function isAuthed(req: NextRequest) {
  return !!req.cookies.get('admin_auth')?.value
}

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const tenantId = await getAdminTenantId()
  const cycle = String(new Date().getFullYear())
  const config = await getBoardConfig('jumaat', cycle, tenantId)
  return NextResponse.json(config)
}

export async function POST(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const tenantId = await getAdminTenantId()
  const body = await req.json()
  const cycle = String(new Date().getFullYear())
  await saveBoardConfig({ board_id: 'jumaat', cycle, ...body }, tenantId)
  return NextResponse.json({ success: true })
}
