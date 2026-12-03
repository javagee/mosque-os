import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { checkRateLimit, clearRateLimit } from '@/lib/rate-limit'

const COOKIE = 'merchant_campaign_auth'
const MAX_AGE = 60 * 60 * 8

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const rlKey = `merchant_campaign_auth:${ip}:${id}`

  const { limited, remaining } = await checkRateLimit(rlKey)
  if (limited) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 })
  }

  const { pin } = await req.json() as { pin: string }
  const campaign = await db.getCampaign(id)

  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
  }

  if (!campaign.merchant_pin) {
    return NextResponse.json({ error: 'Campaign does not have a merchant PIN configured' }, { status: 403 })
  }

  if (!pin || pin !== campaign.merchant_pin) {
    return NextResponse.json({ error: 'Incorrect PIN', attemptsRemaining: remaining }, { status: 401 })
  }

  await clearRateLimit(rlKey)

  const res = NextResponse.json({ success: true, campaignName: campaign.name })
  res.cookies.set(`${COOKIE}_${id}`, campaign.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE,
    path: '/',
  })
  return res
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const res = NextResponse.json({ success: true })
  res.cookies.delete(`${COOKIE}_${id}`)
  return res
}
