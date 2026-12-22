// Multi-tenancy store for IMARA platform super admin.
// Redis key schema: platform:tenant:{id}, platform:tenants (list of IDs)

export type TenantPlan = 'Lite' | 'Standard' | 'Enterprise'
export type TenantStatus = 'active' | 'pending' | 'suspended'

export const TENANT_MODULES = [
  { id: 'finance',   label: 'Finance & Donations' },
  { id: 'events',    label: 'Events & Facilities' },
  { id: 'ramadan',   label: 'Ramadan Board' },
  { id: 'jumaat',    label: 'Jumaat Board' },
  { id: 'lawh',      label: 'Al-Lawh LMS' },
  { id: 'qurbani',   label: 'Qurbani' },
  { id: 'jemaah',    label: 'Jemaah Management' },
  { id: 'waqf',      label: 'Waqf (Endowment)' },
  { id: 'sadaqah',   label: 'Sadaqah' },
] as const

export const COUNTRIES = [
  { code: 'SG', name: 'Singapore', currency: 'SGD', flag: '🇸🇬' },
  { code: 'MY', name: 'Malaysia',  currency: 'MYR', flag: '🇲🇾' },
  { code: 'ID', name: 'Indonesia', currency: 'IDR', flag: '🇮🇩' },
  { code: 'BN', name: 'Brunei',    currency: 'BND', flag: '🇧🇳' },
  { code: 'JO', name: 'Jordan',    currency: 'JOD', flag: '🇯🇴' },
  { code: 'KH', name: 'Cambodia',  currency: 'KHR', flag: '🇰🇭' },
] as const

export interface Tenant {
  id: string
  name: string
  country: string
  plan: TenantPlan
  status: TenantStatus
  admin_username: string
  admin_password: string
  modules: string[]
  address: string
  phone: string
  website: string
  paynow_uen: string
  created_at: string
  updated_at?: string
}

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

async function uniqueId(r: Awaited<ReturnType<typeof getRedis>>, base: string): Promise<string> {
  if (!r) return `${base}-${Date.now()}`
  let id = base
  let n = 1
  while (await r.exists(`platform:tenant:${id}`)) {
    id = `${base}-${n++}`
  }
  return id
}

export async function listTenants(): Promise<Tenant[]> {
  const r = await getRedis()
  if (!r) return []
  const ids = await r.lrange<string>('platform:tenants', 0, -1)
  if (!ids.length) return []
  const tenants = await Promise.all(ids.map(id => r.get<Tenant>(`platform:tenant:${id}`)))
  return tenants.filter(Boolean) as Tenant[]
}

export async function getTenant(id: string): Promise<Tenant | null> {
  const r = await getRedis()
  if (!r) return null
  return r.get<Tenant>(`platform:tenant:${id}`)
}

export async function createTenant(data: Omit<Tenant, 'id' | 'created_at'>): Promise<Tenant> {
  const r = await getRedis()
  const base = slugify(data.name) || 'mosque'
  const id = await uniqueId(r, base)
  const tenant: Tenant = { ...data, id, created_at: new Date().toISOString() }
  if (r) {
    await r.set(`platform:tenant:${id}`, tenant)
    await r.lpush('platform:tenants', id)
  }
  return tenant
}

export async function updateTenant(id: string, data: Partial<Omit<Tenant, 'id' | 'created_at'>>): Promise<Tenant | null> {
  const r = await getRedis()
  if (!r) return null
  const existing = await r.get<Tenant>(`platform:tenant:${id}`)
  if (!existing) return null
  const updated: Tenant = { ...existing, ...data, id, updated_at: new Date().toISOString() }
  await r.set(`platform:tenant:${id}`, updated)
  return updated
}

export async function findTenantByCredentials(username: string, password: string): Promise<Tenant | null> {
  const tenants = await listTenants()
  return tenants.find(t => t.admin_username === username && t.admin_password === password) ?? null
}

export async function deleteTenant(id: string): Promise<void> {
  const r = await getRedis()
  if (!r) return
  await r.del(`platform:tenant:${id}`)
  await r.lrem('platform:tenants', 0, id)
}
