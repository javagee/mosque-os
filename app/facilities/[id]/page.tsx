import { notFound } from 'next/navigation'
import Nav from '@/components/layout/Nav'
import { getFacility } from '@/lib/facility-store'
import FacilityBookingForm from './FacilityBookingForm'
import { FACILITY_TYPES } from '@/types'

export const dynamic = 'force-dynamic'

export default async function FacilityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const facility = await getFacility(id)
  if (!facility || !facility.active) notFound()

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  const typeLabel = FACILITY_TYPES.find(t => t.value === facility.type)?.label

  const location = [facility.building, facility.level, facility.room].filter(Boolean).join(' · ')

  return (
    <>
      <Nav mosqueName={mosqueName} />
      <main className="min-h-screen bg-[#F0F4F3] px-6 py-12">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className="text-[#C9A84C] text-xs font-semibold tracking-widest">FACILITY</p>
              {typeLabel && (
                <span className="px-2 py-0.5 rounded-full bg-[#1A3D2B]/10 text-[#1A3D2B] text-[10px] font-semibold">{typeLabel}</span>
              )}
            </div>
            <h1 className="text-3xl font-bold text-[#1A3D2B]">{facility.name}</h1>
            {location && <p className="text-sm text-gray-500 mt-1">{location}</p>}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
            {facility.description && <p className="text-gray-600 text-sm">{facility.description}</p>}
            <div className="flex flex-wrap gap-4 text-sm text-gray-600">
              {facility.capacity && (
                <span>Capacity: <span className="font-medium text-gray-800">{facility.capacity} pax</span></span>
              )}
              {facility.open_time && facility.close_time && (
                <span>Hours: <span className="font-medium text-gray-800">{facility.open_time} – {facility.close_time}</span></span>
              )}
              {facility.min_notice_hours && (
                <span>Min notice: <span className="font-medium text-gray-800">{facility.min_notice_hours}h</span></span>
              )}
              {facility.price_per_hour != null && facility.price_per_hour > 0 && (
                <span>Rate: <span className="font-medium text-[#1A3D2B]">S${(facility.price_per_hour / 100).toFixed(0)}/hr</span></span>
              )}
              {facility.price_flat != null && facility.price_flat > 0 && (
                <span>Flat rate: <span className="font-medium text-[#1A3D2B]">S${(facility.price_flat / 100).toFixed(0)}/session</span></span>
              )}
              {facility.price_per_hour === 0 && facility.price_flat === 0 && (
                <span className="font-semibold text-emerald-600">Free</span>
              )}
            </div>
            {facility.amenities && facility.amenities.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Included amenities</p>
                <div className="flex flex-wrap gap-1.5">
                  {facility.amenities.map(a => (
                    <span key={a} className="px-2.5 py-1 rounded-full bg-[#1A3D2B]/8 text-[#1A3D2B] text-xs font-medium">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[#1A3D2B] text-base">Request to book</h2>
              <a href="/facilities/track" className="text-xs text-gray-400 hover:text-[#1A3D2B] transition-colors">
                Track existing booking →
              </a>
            </div>
            <FacilityBookingForm
              facilityId={id}
              facilityName={facility.name}
              openTime={facility.open_time}
              closeTime={facility.close_time}
              minNoticeHours={facility.min_notice_hours}
            />
          </div>
        </div>
      </main>
    </>
  )
}
