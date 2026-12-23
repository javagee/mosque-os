// Pure key-prefix utility — no server imports, safe for client and server.
export function tenantPrefix(tenantId?: string | null): string {
  if (tenantId) return `t:${tenantId}:`
  return process.env.MOSQUE_ID ? `${process.env.MOSQUE_ID}:` : ''
}
