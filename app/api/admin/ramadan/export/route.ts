import { NextRequest, NextResponse } from 'next/server'
import { getNightSlots } from '@/lib/ramadan-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

function isAuthed(req: NextRequest) {
  return !!req.cookies.get('admin_auth')?.value
}

function esc(v: string | number | undefined | null) {
  const s = String(v ?? '')
  return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
}

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const tenantId = await getAdminTenantId()
  const year = new Date().getFullYear()
  const allSlots = (await Promise.all(
    Array.from({ length: 30 }, (_, i) => getNightSlots(year, i + 1, tenantId))
  )).flat()

  const headers = [
    'Night', 'Slot ID', 'Meal Type', 'Amount (SGD)', 'Status',
    'Donor Name', 'Donor Email', 'Anonymous',
    'Order Reference', 'Receipt Ref',
    'Created At (SGT)', 'Sponsored At (SGT)',
  ]

  const rows = allSlots.map(s => [
    s.night,
    s.id,
    s.meal_type,
    (s.amount / 100).toFixed(2),
    s.status,
    s.donor_anonymous ? '' : (s.donor_name ?? ''),
    s.donor_email ?? '',
    s.donor_anonymous ? 'Yes' : 'No',
    s.order_reference ?? '',
    s.receipt_ref ?? '',
    new Date(s.created_at).toLocaleString('en-SG', { timeZone: 'Asia/Singapore' }),
    s.sponsored_at ? new Date(s.sponsored_at).toLocaleString('en-SG', { timeZone: 'Asia/Singapore' }) : '',
  ].map(esc).join(','))

  const csv = [headers.join(','), ...rows].join('\r\n')
  const date = new Date().toISOString().slice(0, 10)

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="ramadan-slots-${year}-${date}.csv"`,
    },
  })
}
