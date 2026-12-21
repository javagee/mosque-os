import { NextRequest, NextResponse } from 'next/server'
import { getAdminNotificationEmail, getEnableZakat, getSetting, setSetting, deleteSetting, getTransactionCount, getAnnualAllocation, getMosqueProfile } from '@/lib/settings-store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const mosqueProfile = await getMosqueProfile()
  const year = new Date().getFullYear()
  const [notificationEmail, enableZakat, transactionCount, annualAllocation] = await Promise.all([
    getAdminNotificationEmail(),
    getEnableZakat(),
    getTransactionCount(year),
    getAnnualAllocation(),
  ])
  return NextResponse.json({ notificationEmail: notificationEmail ?? '', enableZakat, transactionCount, annualAllocation, year, mosqueProfile })
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const { notificationEmail, enableZakat, annualAllocation, mosqueName, mosqueAddress, mosquePhone, mosqueWebsite } = body as {
    notificationEmail?: string; enableZakat?: boolean; annualAllocation?: number
    mosqueName?: string; mosqueAddress?: string; mosquePhone?: string; mosqueWebsite?: string
  }

  // Mosque profile fields
  for (const [key, val] of [
    ['mosque_name', mosqueName], ['mosque_address', mosqueAddress],
    ['mosque_phone', mosquePhone], ['mosque_website', mosqueWebsite],
  ] as const) {
    if (val !== undefined) {
      const trimmed = val.trim()
      trimmed ? await setSetting(key, trimmed) : await deleteSetting(key)
    }
  }

  if (notificationEmail !== undefined) {
    const trimmed = notificationEmail.trim()
    if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
    }
    if (trimmed) {
      await setSetting('admin_notification_email', trimmed)
    } else {
      await deleteSetting('admin_notification_email')
    }
  }

  if (enableZakat !== undefined) {
    await setSetting('enable_zakat', enableZakat ? 'true' : 'false')
  }

  if (annualAllocation !== undefined && annualAllocation > 0) {
    await setSetting('annual_allocation', String(annualAllocation))
  }

  return NextResponse.json({ success: true })
}
