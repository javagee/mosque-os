import { dbFor } from '@/lib/db'
import CampaignsAdmin from './CampaignsAdmin'
import { getAdminTenantId, getMosqueName } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export default async function AdminCampaignsPage() {
  const tenantId = await getAdminTenantId()
  const campaigns = await dbFor(tenantId).getAllCampaigns()
  const mosqueName = await getMosqueName(tenantId)
  return <CampaignsAdmin initialCampaigns={campaigns} mosqueName={mosqueName} />
}
