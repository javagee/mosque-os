import { NextRequest, NextResponse } from 'next/server'
import { getBoardConfig, saveBoardConfig } from '@/lib/board-store'

export const dynamic = 'force-dynamic'

function isAuthed(req: NextRequest) {
  return !!req.cookies.get('admin_auth')?.value
}

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const cycle = String(new Date().getFullYear())
  const config = await getBoardConfig('jumaat', cycle)
  return NextResponse.json(config)
}

export async function POST(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const cycle = String(new Date().getFullYear())
  await saveBoardConfig({ board_id: 'jumaat', cycle, ...body })
  return NextResponse.json({ success: true })
}
