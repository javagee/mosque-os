import { NextRequest, NextResponse } from 'next/server'
import { getAdminNotificationEmail, getEnableZakat, getSetting, setSetting, deleteSetting, getTransactionCount, getAnnualAllocation, getMosqueProfile } from '@/lib/settings-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export async function GET() {
  const tenantId = await getAdminTenantId()
  const mosqueProfile = await getMosqueProfile(tenantId)
  const year = new Date().getFullYear()
  const [notificationEmail, enableZakat, transactionCount, annualAllocation] = await Promise.all([
    getAdminNotificationEmail(tenantId),
    getEnableZakat(tenantId),
    getTransactionCount(year, tenantId),
    getAnnualAllocation(tenantId),
  ])
  return NextResponse.json({ notificationEmail: notificationEmail ?? '', enableZakat, transactionCount, annualAllocation, year, mosqueProfile })
}

export async function PUT(req: NextRequest) {
  const tenantId = await getAdminTenantId()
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
      trimmed ? await setSetting(key, trimmed, tenantId) : await deleteSetting(key, tenantId)
    }
  }

  if (notificationEmail !== undefined) {
    const trimmed = notificationEmail.trim()
    if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
    }
    if (trimmed) {
      await setSetting('admin_notification_email', trimmed, tenantId)
    } else {
      await deleteSetting('admin_notification_email', tenantId)
    }
  }

  if (enableZakat !== undefined) {
    await setSetting('enable_zakat', enableZakat ? 'true' : 'false', tenantId)
  }

  if (annualAllocation !== undefined && annualAllocation > 0) {
    await setSetting('annual_allocation', String(annualAllocation), tenantId)
  }

  return NextResponse.json({ success: true })
}
