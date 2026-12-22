export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'
import PlatformClient from './PlatformClient'
import { listTenants } from '@/lib/tenant-store'

export default async function PlatformPage() {
  const jar = await cookies()
  if (!jar.get('admin_auth')?.value) redirect('/admin/login')

  const tenants = await listTenants()

  return (
    <AdminSidebarLayout mosqueName="IMARA Platform">
      <PlatformClient initialTenants={tenants} />
    </AdminSidebarLayout>
  )
}
