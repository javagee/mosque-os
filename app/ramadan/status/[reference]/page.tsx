import Link from 'next/link'
import { getOrder } from '@/lib/order-store'
import { findSlotByOrderRef } from '@/lib/ramadan-store'

export const dynamic = 'force-dynamic'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

export default async function RamadanStatusPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params
  const year = new Date().getFullYear()

  const order = await getOrder(reference)
  const slot = await findSlotByOrderRef(year, reference, order?.mosque_id ?? null)

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'

  if (!order || order.campaign_id !== 'ramadan-slot') {
    return (
      <main className="min-h-screen bg-[#F0F4F3] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center max-w-sm w-full">
          <p className="text-2xl mb-3">🌙</p>
          <h1 className="font-bold text-[#1A3D2B] text-lg mb-2">Sponsorship not found</h1>
          <p className="text-sm text-gray-500 mb-6">We couldn&apos;t find a Ramadan slot sponsorship for <span className="font-mono">{reference}</span>.</p>
          <Link href="/ramadan" className="inline-block px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] transition-colors">
            Browse open nights
          </Link>
        </div>
      </main>
    )
  }

  const statusConfig = {
    pending_payment: { label: 'Payment pending', color: 'bg-amber-100 text-amber-800', desc: 'Complete your PayNow transfer to confirm this slot.' },
    pending_verification: { label: 'Awaiting verification', color: 'bg-blue-100 text-blue-800', desc: 'Payment received — the mosque team will verify your transfer shortly. You will receive a confirmation email once verified.' },
    verified: { label: 'Sponsored', color: 'bg-emerald-100 text-emerald-800', desc: 'JazakAllah Khayran! Your sponsorship has been confirmed. Your receipt has been sent to your email.' },
    cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-800', desc: 'This order was cancelled.' },
  }[order.status] ?? { label: order.status, color: 'bg-gray-100 text-gray-700', desc: '' }

  return (
    <main className="min-h-screen bg-[#F0F4F3]">
      <div className="bg-[#1A3D2B] px-4 py-8 text-center">
        <p className="text-[#C9A84C] font-semibold text-sm mb-1">{mosqueName}</p>
        <h1 className="text-2xl font-bold text-white">Ramadan Sponsorship</h1>
        <p className="text-white/50 text-sm mt-1">Order {reference}</p>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Status card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-4">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusConfig.color}`}>
              {statusConfig.label}
            </span>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">{statusConfig.desc}</p>
        </div>

        {/* Slot details */}
        {slot && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-[#1A3D2B] text-sm mb-3">Slot Details</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Night</span>
                <span className="font-semibold text-gray-800">Night {slot.night}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Meal</span>
                <span className="font-semibold text-gray-800">{slot.meal_type.charAt(0) + slot.meal_type.slice(1).toLowerCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Amount</span>
                <span className="font-semibold text-gray-800">{sgd(slot.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Donor</span>
                <span className="font-semibold text-gray-800">{slot.donor_anonymous ? 'Anonymous' : slot.donor_name}</span>
              </div>
              {slot.receipt_ref && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Receipt</span>
                  <span className="font-mono font-semibold text-[#1A3D2B]">{slot.receipt_ref}</span>
                </div>
              )}
              {slot.receipt_ref && order.status === 'verified' && (
                <div className="pt-2">
                  <a
                    href={`/api/ramadan/receipt/${reference}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3" />
                    </svg>
                    Download Receipt (PDF)
                  </a>
                </div>
              )}
              {slot.sponsored_at && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Verified</span>
                  <span className="text-gray-800">{new Date(slot.sponsored_at).toLocaleDateString('en-SG', { timeZone: 'Asia/Singapore', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="flex gap-3">
          <Link href="/ramadan" className="flex-1 py-2.5 text-center bg-white border border-gray-200 text-sm font-semibold text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
            View board
          </Link>
          {order.status === 'pending_payment' && (
            <Link href={`/pay/${reference}`} className="flex-1 py-2.5 text-center bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] transition-colors">
              Complete payment
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
