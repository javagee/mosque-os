export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'
import PlatformClient from './PlatformClient'
import { listTenants } from '@/lib/tenant-store'

export default async function PlatformPage() {
  const jar = await cookies()
  const role = jar.get('admin_auth')?.value
  if (!role) redirect('/admin/login')
  // Regular mosque admins don't have access to multi-tenancy management
  if (role !== 'superadmin') redirect('/admin')

  const tenants = await listTenants()

  return (
    <AdminSidebarLayout mosqueName="IMARA Platform">
      <PlatformClient initialTenants={tenants} />
    </AdminSidebarLayout>
  )
}
