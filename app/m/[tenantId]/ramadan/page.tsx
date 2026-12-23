import { renderRamadanPage } from '@/app/ramadan/page'

export const dynamic = 'force-dynamic'

export default async function TenantRamadanPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params
  return renderRamadanPage(tenantId, `/m/${tenantId}/ramadan`)
}
