'use client'

import { useState, useEffect } from 'react'
import type { Tenant, TenantPlan, TenantStatus } from '@/lib/tenant-store'
import { TENANT_MODULES, COUNTRIES } from '@/lib/tenant-store'

const PLANS: TenantPlan[] = ['Lite', 'Standard', 'Enterprise']
const PLAN_COLORS: Record<TenantPlan, string> = {
  Lite: 'bg-sky-100 text-sky-700',
  Standard: 'bg-purple-100 text-purple-700',
  Enterprise: 'bg-amber-100 text-amber-800',
}
const STATUS_COLORS: Record<TenantStatus, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  suspended: 'bg-red-100 text-red-600',
}

function initials(name: string) {
  return name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

function copyToClipboard(text: string, setCopied: (k: string) => void, key: string) {
  navigator.clipboard.writeText(text).then(() => {
    setCopied(key)
    setTimeout(() => setCopied(''), 1500)
  })
}

const DEFAULT_MODULES = ['finance', 'events', 'ramadan']

function TenantDrawer({
  tenant,
  onClose,
  onSaved,
}: {
  tenant: Partial<Tenant> | null  // null = create mode
  onClose: () => void
  onSaved: (t: Tenant) => void
}) {
  const isEdit = !!tenant?.id
  const [name, setName] = useState(tenant?.name ?? '')
  const [country, setCountry] = useState(tenant?.country ?? 'SG')
  const [plan, setPlan] = useState<TenantPlan>(tenant?.plan ?? 'Standard')
  const [status, setStatus] = useState<TenantStatus>(tenant?.status ?? 'pending')
  const [adminUser, setAdminUser] = useState(tenant?.admin_username ?? '')
  const [adminPass, setAdminPass] = useState(tenant?.admin_password ?? '')
  const [address, setAddress] = useState(tenant?.address ?? '')
  const [phone, setPhone] = useState(tenant?.phone ?? '')
  const [website, setWebsite] = useState(tenant?.website ?? '')
  const [uen, setUen] = useState(tenant?.paynow_uen ?? '')
  const [modules, setModules] = useState<string[]>(tenant?.modules ?? DEFAULT_MODULES)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [showPass, setShowPass] = useState(false)

  function toggleModule(id: string) {
    setModules(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !adminUser.trim() || !adminPass.trim()) {
      setError('Mosque name, admin username, and password are required')
      return
    }
    setSaving(true)
    setError('')
    try {
      const url = isEdit ? `/api/admin/tenants/${tenant!.id}` : '/api/admin/tenants'
      const method = isEdit ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, country, plan, status, admin_username: adminUser, admin_password: adminPass, modules, address, phone, website, paynow_uen: uen }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed to save'); return }
      onSaved(data.tenant)
    } catch {
      setError('Network error — please try again')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div>
            <p className="text-xs font-semibold text-[#C9A84C] uppercase tracking-widest">
              {isEdit ? 'Edit Mosque Account' : 'New Mosque Account'}
            </p>
            <h2 className="text-lg font-bold text-[#1A3D2B] mt-0.5">{isEdit ? tenant!.name : 'Create Mosque'}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 px-6 py-6 space-y-6">
          {/* Mosque identity */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Mosque Details</h3>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Mosque name *</label>
              <input value={name} onChange={e => setName(e.target.value)} required placeholder="e.g. Masjid Al-Istiqamah"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Country</label>
                <select value={country} onChange={e => setCountry(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20">
                  {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Status</label>
                <select value={status} onChange={e => setStatus(e.target.value as TenantStatus)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20">
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Address</label>
              <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Street, postal code"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Phone</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+65 6xxx xxxx"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">PayNow UEN</label>
                <input value={uen} onChange={e => setUen(e.target.value)} placeholder="e.g. T08SS0001H"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Website</label>
              <input type="url" value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://your-mosque-website.sg"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" />
            </div>
          </section>

          {/* Plan */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Subscription Plan</h3>
            <div className="grid grid-cols-3 gap-2">
              {PLANS.map(p => (
                <button key={p} type="button" onClick={() => setPlan(p)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${plan === p ? 'bg-[#1A3D2B] text-white border-[#1A3D2B]' : 'bg-white text-gray-600 border-gray-200 hover:border-[#1A3D2B]/40'}`}>
                  {p}
                </button>
              ))}
            </div>
            <div className="text-xs text-gray-400 flex gap-4">
              <span>Lite — S$3,000/yr</span>
              <span>Standard — S$4,800/yr</span>
              <span>Enterprise — from S$9,000/yr</span>
            </div>
          </section>

          {/* Modules */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Modules</h3>
            <div className="grid grid-cols-1 gap-2">
              {TENANT_MODULES.map(m => (
                <label key={m.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${modules.includes(m.id) ? 'border-[#1A3D2B]/30 bg-emerald-50' : 'border-gray-200 bg-white'}`}>
                  <div onClick={() => toggleModule(m.id)}
                    className={`w-9 h-5 rounded-full flex-shrink-0 transition-colors ${modules.includes(m.id) ? 'bg-[#1A3D2B]' : 'bg-gray-200'}`}>
                    <div className={`w-4 h-4 bg-white rounded-full m-0.5 transition-transform shadow-sm ${modules.includes(m.id) ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                  <span className={`text-sm font-medium ${modules.includes(m.id) ? 'text-[#1A3D2B]' : 'text-gray-500'}`}>{m.label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Admin credentials */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Admin Credentials</h3>
            <p className="text-xs text-gray-400">These credentials will be shared with the mosque admin to access their IMARA dashboard.</p>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Username *</label>
              <div className="flex gap-2">
                <input value={adminUser} onChange={e => setAdminUser(e.target.value)} required placeholder="e.g. masjid-khalid-admin"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B]" />
                <button type="button" onClick={() => copyToClipboard(adminUser, setCopied, 'user')}
                  className="px-3 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-500 hover:border-[#1A3D2B] transition-colors">
                  {copied === 'user' ? '✓' : 'Copy'}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">Password *</label>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input value={adminPass} onChange={e => setAdminPass(e.target.value)} required
                    type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B] pr-16" />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600">
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                </div>
                <button type="button" onClick={() => copyToClipboard(adminPass, setCopied, 'pass')}
                  className="px-3 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-500 hover:border-[#1A3D2B] transition-colors">
                  {copied === 'pass' ? '✓' : 'Copy'}
                </button>
              </div>
            </div>
            {isEdit && (
              <p className="text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                Changing credentials here does not automatically update the mosque's Vercel env vars. Update ADMIN_USERNAME / ADMIN_PASSWORD in their deployment separately.
              </p>
            )}
          </section>

          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}

          <div className="flex gap-3 pb-6">
            <button type="submit" disabled={saving}
              className="flex-1 py-3 bg-[#1A3D2B] text-white font-bold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-40 transition-colors">
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Mosque Account'}
            </button>
            <button type="button" onClick={onClose}
              className="px-5 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CredentialsPill({ tenant }: { tenant: Tenant }) {
  const [copied, setCopied] = useState('')
  const [expanded, setExpanded] = useState(false)
  return (
    <div>
      <button onClick={() => setExpanded(e => !e)} className="text-xs text-[#1A3D2B] font-semibold hover:underline">
        {expanded ? 'Hide credentials' : 'View credentials'}
      </button>
      {expanded && (
        <div className="mt-2 p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Username: <span className="font-mono text-gray-700">{tenant.admin_username}</span></span>
            <button onClick={() => copyToClipboard(tenant.admin_username, setCopied, 'u')} className="text-[10px] text-gray-400 hover:text-[#1A3D2B]">{copied === 'u' ? '✓ Copied' : 'Copy'}</button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Password: <span className="font-mono text-gray-700">{'•'.repeat(tenant.admin_password.length)}</span></span>
            <button onClick={() => copyToClipboard(tenant.admin_password, setCopied, 'p')} className="text-[10px] text-gray-400 hover:text-[#1A3D2B]">{copied === 'p' ? '✓ Copied' : 'Copy'}</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PlatformClient({ initialTenants }: { initialTenants: Tenant[] }) {
  const [tenants, setTenants] = useState(initialTenants)
  const [drawer, setDrawer] = useState<'create' | Tenant | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filterCountry, setFilterCountry] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  const filtered = tenants.filter(t => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false
    if (filterCountry && t.country !== filterCountry) return false
    if (filterStatus && t.status !== filterStatus) return false
    return true
  })

  const stats = {
    total: tenants.length,
    active: tenants.filter(t => t.status === 'active').length,
    pending: tenants.filter(t => t.status === 'pending').length,
    countries: [...new Set(tenants.map(t => t.country))].length,
  }

  function handleSaved(tenant: Tenant) {
    setTenants(prev => {
      const idx = prev.findIndex(t => t.id === tenant.id)
      if (idx >= 0) { const next = [...prev]; next[idx] = tenant; return next }
      return [tenant, ...prev]
    })
    setDrawer(null)
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return
    setDeleting(id)
    await fetch(`/api/admin/tenants/${id}`, { method: 'DELETE' })
    setTenants(prev => prev.filter(t => t.id !== id))
    setDeleting(null)
  }

  const countryMap = Object.fromEntries(COUNTRIES.map(c => [c.code, c]))

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C9A84C] uppercase tracking-widest">Super Admin</p>
          <h1 className="text-2xl font-bold text-[#1A3D2B]">Multi-Tenancy Management</h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage mosque accounts, plans, and module access.</p>
        </div>
        <button onClick={() => setDrawer('create')}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#1A3D2B] text-white font-semibold rounded-xl hover:bg-[#2D6A4F] transition-colors text-sm flex-shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Mosque
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Mosques', value: stats.total, color: 'text-[#1A3D2B]' },
          { label: 'Active', value: stats.active, color: 'text-emerald-600' },
          { label: 'Pending', value: stats.pending, color: 'text-amber-600' },
          { label: 'Countries', value: stats.countries, color: 'text-blue-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search mosque name…"
          className="px-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B] flex-1 min-w-48" />
        <select value={filterCountry} onChange={e => setFilterCountry(e.target.value)}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20">
          <option value="">All countries</option>
          {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* Tenant list */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F0EC] flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-[#1A3D2B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <p className="font-semibold text-gray-700 mb-1">{tenants.length === 0 ? 'No mosque accounts yet' : 'No results'}</p>
          <p className="text-sm text-gray-400 mb-4">{tenants.length === 0 ? 'Create your first mosque account to get started.' : 'Try adjusting the filters.'}</p>
          {tenants.length === 0 && (
            <button onClick={() => setDrawer('create')}
              className="px-5 py-2.5 bg-[#1A3D2B] text-white font-semibold rounded-xl text-sm hover:bg-[#2D6A4F] transition-colors">
              New Mosque Account
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(tenant => {
            const country = countryMap[tenant.country]
            return (
              <div key={tenant.id} className="bg-white rounded-2xl border border-gray-100 p-5">
                <div className="flex flex-wrap items-start gap-4">
                  {/* Avatar + name */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#1A3D2B] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      {initials(tenant.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#1A3D2B] truncate">{tenant.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {country && <span className="text-xs text-gray-500">{country.flag} {country.name}</span>}
                        {tenant.address && <span className="text-xs text-gray-400 truncate max-w-48">· {tenant.address}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PLAN_COLORS[tenant.plan]}`}>{tenant.plan}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[tenant.status]}`}>{tenant.status.toUpperCase()}</span>
                    <span className="text-[10px] text-gray-400">{tenant.modules.length} modules</span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => setDrawer(tenant)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#1A3D2B] border border-[#1A3D2B]/20 rounded-lg hover:bg-emerald-50 transition-colors">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(tenant.id, tenant.name)} disabled={deleting === tenant.id}
                      className="px-3 py-1.5 text-xs font-semibold text-red-500 border border-red-100 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-40">
                      {deleting === tenant.id ? '…' : 'Delete'}
                    </button>
                  </div>
                </div>

                {/* Modules + credentials */}
                <div className="mt-4 pt-4 border-t border-gray-50 flex flex-wrap gap-4 items-start">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-400 mb-1.5">Active modules</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tenant.modules.map(m => {
                        const mod = TENANT_MODULES.find(x => x.id === m)
                        return mod ? (
                          <span key={m} className="text-[11px] px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-lg font-medium">{mod.label}</span>
                        ) : null
                      })}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <CredentialsPill tenant={tenant} />
                  </div>
                </div>

                {/* Contact row */}
                {(tenant.phone || tenant.website || tenant.paynow_uen) && (
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-400">
                    {tenant.phone && <span>📞 {tenant.phone}</span>}
                    {tenant.website && <a href={tenant.website} target="_blank" rel="noopener noreferrer" className="hover:text-[#1A3D2B]">🌐 {tenant.website.replace(/^https?:\/\//, '')}</a>}
                    {tenant.paynow_uen && <span>PayNow UEN: <span className="font-mono">{tenant.paynow_uen}</span></span>}
                    <span className="text-gray-300">Since {new Date(tenant.created_at).toLocaleDateString('en-SG', { month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Drawer */}
      {drawer !== null && (
        <TenantDrawer
          tenant={drawer === 'create' ? null : drawer}
          onClose={() => setDrawer(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
