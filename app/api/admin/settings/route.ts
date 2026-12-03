import { NextRequest, NextResponse } from 'next/server'
import { getAdminNotificationEmail, getEnableZakat, setSetting, deleteSetting, getTransactionCount, getAnnualAllocation } from '@/lib/settings-store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const year = new Date().getFullYear()
  const [notificationEmail, enableZakat, transactionCount, annualAllocation] = await Promise.all([
    getAdminNotificationEmail(),
    getEnableZakat(),
    getTransactionCount(year),
    getAnnualAllocation(),
  ])
  return NextResponse.json({ notificationEmail: notificationEmail ?? '', enableZakat, transactionCount, annualAllocation, year })
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const { notificationEmail, enableZakat, annualAllocation } = body as { notificationEmail?: string; enableZakat?: boolean; annualAllocation?: number }

  if (notificationEmail === undefined && enableZakat === undefined) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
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
