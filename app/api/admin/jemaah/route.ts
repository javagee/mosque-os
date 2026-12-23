import { NextResponse } from 'next/server'
import { saveJemaah, getJemaahByEmail, generateJemaahId } from '@/lib/jemaah-store'
import type { Jemaah } from '@/types'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const { name, email, phone } = await req.json() as { name: string; email: string; phone?: string }
  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
  }
  const existing = await getJemaahByEmail(email.trim())
  if (existing) {
    return NextResponse.json({ error: 'A member with this email already exists' }, { status: 409 })
  }
  const member: Jemaah = {
    id: generateJemaahId(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone?.trim() || undefined,
    created_at: new Date().toISOString(),
  }
  await saveJemaah(member)
  return NextResponse.json(member, { status: 201 })
}
