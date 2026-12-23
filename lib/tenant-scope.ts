import { cookies } from 'next/headers'
export { tenantPrefix } from './tenant-prefix'

// Server-only: reads admin_tenant_id cookie from request context.
export async function getAdminTenantId(): Promise<string | null> {
  const jar = await cookies()
  return jar.get('admin_tenant_id')?.value ?? null
}

// Returns the mosque display name: tenant record name > env var > fallback.
export async function getMosqueName(tenantId: string | null): Promise<string> {
  if (tenantId) {
    const { getTenant } = await import('@/lib/tenant-store')
    const t = await getTenant(tenantId)
    if (t?.name) return t.name
  }
  return process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
}
