import { db } from '@/lib/db'
import CampaignsAdmin from './CampaignsAdmin'
import { getAdminTenantId, getMosqueName } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export default async function AdminCampaignsPage() {
  const campaigns = await db.getAllCampaigns()
  const tenantId = await getAdminTenantId()
  const mosqueName = await getMosqueName(tenantId)
  return <CampaignsAdmin initialCampaigns={campaigns} mosqueName={mosqueName} />
}
