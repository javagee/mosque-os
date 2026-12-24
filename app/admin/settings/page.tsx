import { getAdminNotificationEmail, getEnableZakat, getTransactionCount, getAnnualAllocation, getMosqueProfile, getSetting } from '@/lib/settings-store'
import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'
import AdminSettingsForm from './AdminSettingsForm'
import TwoFactorSetup from './TwoFactorSetup'
import { getAdminTenantId, getMosqueName } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export default async function AdminSettingsPage() {
  const year = new Date().getFullYear()
  const tenantId = await getAdminTenantId()
  const [notificationEmail, enableZakat, transactionCount, annualAllocation, mosqueProfile, totpEnabled] = await Promise.all([
    getAdminNotificationEmail(),
    getEnableZakat(),
    getTransactionCount(year),
    getAnnualAllocation(),
    getMosqueProfile(),
    getSetting('totp_enabled', tenantId),
  ])
  const mosqueName = await getMosqueName(tenantId)

  return (
    <AdminSidebarLayout mosqueName={mosqueName}>
      <div className="p-6 space-y-6">

        <div>
          <p className="text-[#C9A84C] text-xs font-semibold tracking-widest mb-0.5">SETTINGS</p>
          <h1 className="text-2xl font-bold text-[#1A3D2B]">{mosqueName}</h1>
          <p className="text-sm text-gray-400 mt-0.5">Admin configuration</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden max-w-2xl">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Mosque Profile</h2>
            <p className="text-sm text-gray-400 mt-1">Basic details about your mosque shown across the platform.</p>
          </div>
          <div className="px-6 py-6">
            <AdminSettingsForm initialEmail={notificationEmail ?? ''} initialEnableZakat={enableZakat} transactionCount={transactionCount} annualAllocation={annualAllocation} year={year} mosqueProfile={mosqueProfile} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden max-w-2xl">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Two-Factor Authentication</h2>
            <p className="text-sm text-gray-400 mt-1">Protect your admin login with Google Authenticator.</p>
          </div>
          <div className="px-6 py-6">
            <TwoFactorSetup enabled={totpEnabled === 'true'} />
          </div>
        </div>

      </div>
    </AdminSidebarLayout>
  )
}
