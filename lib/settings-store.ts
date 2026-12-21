// Thin key-value store for admin-editable settings.
// Uses Upstash when available, falls back to env vars for read-only defaults.
// Key schema: settings:{key}

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

export async function getSetting(key: string): Promise<string | null> {
  const r = await getRedis()
  if (r) return r.get<string>(`settings:${key}`)
  return null
}

export async function setSetting(key: string, value: string): Promise<void> {
  const r = await getRedis()
  if (!r) throw new Error('Upstash not configured — cannot save settings')
  await r.set(`settings:${key}`, value)
}

export async function deleteSetting(key: string): Promise<void> {
  const r = await getRedis()
  if (r) await r.del(`settings:${key}`)
}

// Mosque profile helpers — DB override takes precedence over env vars
export async function getMosqueProfile(): Promise<{ name: string; address: string; phone: string; website: string }> {
  const r = await getRedis()
  const [name, address, phone, website] = r
    ? await Promise.all([
        r.get<string>('settings:mosque_name'),
        r.get<string>('settings:mosque_address'),
        r.get<string>('settings:mosque_phone'),
        r.get<string>('settings:mosque_website'),
      ])
    : [null, null, null, null]
  return {
    name: name ?? process.env.NEXT_PUBLIC_MOSQUE_NAME ?? '',
    address: address ?? '',
    phone: phone ?? '',
    website: website ?? process.env.NEXT_PUBLIC_APP_URL ?? '',
  }
}

// Returns the admin notification email: DB override takes precedence over env var
export async function getAdminNotificationEmail(): Promise<string | null> {
  const stored = await getSetting('admin_notification_email')
  if (stored) return stored
  return process.env.ADMIN_NOTIFICATION_EMAIL ?? null
}

// Returns whether zakat collection is enabled (default: true)
export async function getEnableZakat(): Promise<boolean> {
  const stored = await getSetting('enable_zakat')
  if (stored !== null) return stored === 'true'
  return true
}

// ARCH-002: annual transaction quota tracking
export async function incrementTransactionCount(): Promise<number> {
  const r = await getRedis()
  if (!r) return 0
  const year = new Date().getFullYear()
  return r.incr(`settings:transactions:${year}`)
}

export async function getTransactionCount(year?: number): Promise<number> {
  const r = await getRedis()
  if (!r) return 0
  const y = year ?? new Date().getFullYear()
  return (await r.get<number>(`settings:transactions:${y}`)) ?? 0
}

export async function getAnnualAllocation(): Promise<number> {
  const stored = await getSetting('annual_allocation')
  return stored ? parseInt(stored, 10) : 1000
}
