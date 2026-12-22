import { NextResponse } from 'next/server'
import { getFacility, generateBookingId, saveBooking, getFacilityBookingsForDate } from '@/lib/facility-store'
import type { FacilityBooking } from '@/types'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date')
  if (!date) return NextResponse.json({ error: 'date param required' }, { status: 400 })
  const bookings = await getFacilityBookingsForDate(id, date)
  return NextResponse.json(bookings.filter(b => b.status === 'confirmed'))
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const facility = await getFacility(id)
  if (!facility || !facility.active) return NextResponse.json({ error: 'Facility not found' }, { status: 404 })

  const body = await req.json()
  const { date, start_time, end_time, purpose, organizer_name, organizer_email, organizer_phone, pax, special_requirements } = body
  if (!date || !start_time || !end_time || !purpose || !organizer_name || !organizer_email) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Validate min notice
  if (facility.min_notice_hours) {
    const bookingStart = new Date(`${date}T${start_time}:00`)
    const hoursUntil = (bookingStart.getTime() - Date.now()) / 36e5
    if (hoursUntil < facility.min_notice_hours) {
      return NextResponse.json({ error: `Minimum ${facility.min_notice_hours} hours notice required` }, { status: 400 })
    }
  }

  // Validate within operating hours
  if (facility.open_time && start_time < facility.open_time) {
    return NextResponse.json({ error: `Facility opens at ${facility.open_time}` }, { status: 400 })
  }
  if (facility.close_time && end_time > facility.close_time) {
    return NextResponse.json({ error: `Facility closes at ${facility.close_time}` }, { status: 400 })
  }
  if (end_time <= start_time) {
    return NextResponse.json({ error: 'End time must be after start time' }, { status: 400 })
  }

  const booking: FacilityBooking = {
    id: generateBookingId(),
    facility_id: id,
    facility_name: facility.name,
    date,
    start_time,
    end_time,
    purpose,
    organizer_name,
    organizer_email,
    organizer_phone: organizer_phone || undefined,
    pax: pax || undefined,
    special_requirements: special_requirements || undefined,
    status: 'pending',
    created_at: new Date().toISOString(),
  }

  await saveBooking(booking)

  // Send confirmation email to applicant
  const BREVO_API_KEY = process.env.BREVO_API_KEY
  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  if (BREVO_API_KEY && !BREVO_API_KEY.includes('REPLACE_ME') && BREVO_API_KEY.length > 10) {
    try {
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { name: mosqueName, email: process.env.BREVO_FROM_EMAIL ?? 'noreply@mosque.sg' },
          to: [{ email: organizer_email }],
          subject: `Facility booking received — ${facility.name} on ${date}`,
          htmlContent: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px;">
  <div style="background:#1A3D2B;border-radius:16px;padding:24px;text-align:center;margin-bottom:24px;">
    <p style="color:#C9A84C;font-size:16px;font-weight:bold;margin:0 0 4px;">Imara · ${mosqueName}</p>
    <h1 style="color:white;margin:0;font-size:24px;">Booking Received</h1>
    <p style="color:rgba(255,255,255,0.7);margin:8px 0 0;font-size:14px;">We'll be in touch once your request is reviewed</p>
  </div>
  <p style="color:#333;font-size:15px;">Assalamu Alaikum ${organizer_name},</p>
  <p style="color:#555;font-size:14px;line-height:1.6;">
    Your facility booking request has been submitted and is pending review by the mosque admin.
  </p>
  <div style="margin:20px 0;padding:16px;background:#FFF8EC;border-radius:12px;border-left:3px solid #C9A84C;">
    <p style="margin:0;font-size:14px;color:#666;line-height:1.8;">
      Facility: <strong>${facility.name}</strong><br/>
      Date: <strong>${date}</strong><br/>
      Time: <strong>${start_time} – ${end_time}</strong><br/>
      Purpose: <strong>${purpose}</strong><br/>
      Booking ID: <strong style="font-family:monospace;">${booking.id}</strong>
    </p>
  </div>
  <p style="color:#555;font-size:13px;">You will receive another email once your booking is confirmed or if further information is needed.</p>
  <p style="margin-top:20px;font-size:11px;color:#aaa;text-align:center;">${mosqueName} · Powered by Imara</p>
</div>`,
        }),
      })
    } catch (e) {
      console.error('Facility booking confirmation email failed:', e)
    }
  }

  return NextResponse.json({ id: booking.id }, { status: 201 })
}
