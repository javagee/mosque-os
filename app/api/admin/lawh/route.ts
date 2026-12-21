export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getAllHalaqah, saveHalaqah } from '@/lib/lawh-store'
import type { Halaqah } from '@/lib/lawh-store'

export async function GET() {
  const list = await getAllHalaqah()
  return NextResponse.json(list)
}

export async function POST(req: Request) {
  const body = await req.json()
  const h: Halaqah = {
    id: `hlq_${Date.now()}`,
    name: body.name,
    subject: body.subject,
    ustaz: body.ustaz,
    schedule: body.schedule,
    venue: body.venue,
    level: body.level ?? 'Halaqah',
    learners: [],
    materials: [],
    attendance: [],
    created_at: new Date().toISOString(),
    active: true,
  }
  await saveHalaqah(h)
  return NextResponse.json(h, { status: 201 })
}
