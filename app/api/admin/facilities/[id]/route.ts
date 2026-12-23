import { NextResponse } from 'next/server'
import { getFacility, saveFacility } from '@/lib/facility-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const tenantId = await getAdminTenantId()
  const existing = await getFacility(id, tenantId)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await req.json()
  const updated = {
    ...existing,
    name: body.name ?? existing.name,
    type: body.type || existing.type,
    description: body.description ?? existing.description,
    building: body.building ?? existing.building,
    level: body.level ?? existing.level,
    room: body.room ?? existing.room,
    capacity: body.capacity != null ? Number(body.capacity) : existing.capacity,
    amenities: Array.isArray(body.amenities) ? (body.amenities.length ? body.amenities : undefined) : existing.amenities,
    open_time: body.open_time ?? existing.open_time,
    close_time: body.close_time ?? existing.close_time,
    min_notice_hours: body.min_notice_hours != null ? Number(body.min_notice_hours) : existing.min_notice_hours,
    price_per_hour: body.price_per_hour != null ? body.price_per_hour : existing.price_per_hour,
    price_flat: body.price_flat != null ? body.price_flat : existing.price_flat,
    image_url: body.image_url ?? existing.image_url,
    active: body.active ?? existing.active,
  }

  await saveFacility(updated, tenantId)
  return NextResponse.json(updated)
}
