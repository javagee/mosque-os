import { cookies } from 'next/headers'
export { tenantPrefix } from './tenant-prefix'

// Server-only: reads admin_tenant_id cookie from request context.
export async function getAdminTenantId(): Promise<string | null> {
  const jar = await cookies()
  return jar.get('admin_tenant_id')?.value ?? null
}
