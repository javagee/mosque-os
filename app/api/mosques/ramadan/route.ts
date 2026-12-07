import { NextRequest, NextResponse } from 'next/server'
import { MOSQUES_SG } from '@/lib/mosques-sg'
import { getMosqueNightSlotSummary } from '@/lib/ramadan-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const year = parseInt(searchParams.get('year') ?? String(new Date().getFullYear()))
  const night = parseInt(searchParams.get('night') ?? '20')
  const district = searchParams.get('district') ?? ''

  let mosques = MOSQUES_SG.filter(m => m.imara_url && m.redis_prefix !== undefined)
  if (district) mosques = mosques.filter(m => m.district === district)

  const results = await Promise.all(mosques.map(async m => {
    const summary = await getMosqueNightSlotSummary(m.redis_prefix!, year, night)
    return { id: m.id, name: m.name, district: m.district, area: m.area, imara_url: m.imara_url, ...summary }
  }))

  return NextResponse.json(results)
}
