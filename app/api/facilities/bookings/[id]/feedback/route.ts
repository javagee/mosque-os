import { NextResponse } from 'next/server'
import { getBooking, saveBooking } from '@/lib/facility-store'

export const dynamic = 'force-dynamic'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { email, rating, comment } = await req.json()

  if (!email || !rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Invalid feedback' }, { status: 400 })
  }

  const booking = await getBooking(id)
  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (booking.organizer_email.toLowerCase() !== email.toLowerCase()) {
    return NextResponse.json({ error: 'Email does not match booking' }, { status: 403 })
  }
  if (booking.status !== 'confirmed') {
    return NextResponse.json({ error: 'Feedback only allowed on confirmed bookings' }, { status: 400 })
  }
  if (booking.feedback_rating) {
    return NextResponse.json({ error: 'Feedback already submitted' }, { status: 409 })
  }

  await saveBooking({ ...booking, feedback_rating: rating, feedback_comment: comment || undefined })
  return NextResponse.json({ ok: true })
}
