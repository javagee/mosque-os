import { NextResponse } from 'next/server'
import { getAllFacilities, saveFacility, generateFacilityId } from '@/lib/facility-store'
import type { Facility } from '@/types'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export async function GET() {
  const tenantId = await getAdminTenantId()
  return NextResponse.json(await getAllFacilities(tenantId))
}

export async function POST(req: Request) {
  const body = await req.json()
  const { name, description, capacity, type, building, level, room, amenities, open_time, close_time, min_notice_hours } = body
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

  const facility: Facility = {
    id: generateFacilityId(),
    name,
    type: type || undefined,
    description: description || undefined,
    building: building || undefined,
    level: level || undefined,
    room: room || undefined,
    capacity: capacity ? Number(capacity) : undefined,
    amenities: Array.isArray(amenities) && amenities.length ? amenities : undefined,
    open_time: open_time || undefined,
    close_time: close_time || undefined,
    min_notice_hours: min_notice_hours ? Number(min_notice_hours) : undefined,
    active: true,
    created_at: new Date().toISOString(),
  }

  const tenantId = await getAdminTenantId()
  await saveFacility(facility, tenantId)
  return NextResponse.json(facility, { status: 201 })
}
