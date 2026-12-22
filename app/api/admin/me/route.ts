import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export const dynamic = 'force-dynamic'

export async function GET() {
  const jar = await cookies()
  const role = jar.get('admin_auth')?.value ?? null
  if (!role) return NextResponse.json({ role: null }, { status: 401 })
  return NextResponse.json({ role })
}
