export interface PrayerTimesResponse {
  fajr: string
  sunrise: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
  date: {
    gregorian: { date: string; month: { en: string }; year: string; day: string; weekday: { en: string } }
    hijri: { date: string; month: { en: string; ar: string }; year: string; day: string }
  }
}

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = await import('@upstash/redis')
  return new Redis({ url, token })
}

function todayDateStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Fetch from MUIS prayertimes.sg API, cached in Redis for 24 h
async function getMuisPrayerTimes(zone: string): Promise<PrayerTimesResponse> {
  const dateKey = todayDateStr()
  const mosqueId = process.env.MOSQUE_ID ?? 'default'
  const cacheKey = `${mosqueId}:prayer:${dateKey}`

  const redis = await getRedis()
  if (redis) {
    const cached = await redis.get<PrayerTimesResponse>(cacheKey)
    if (cached) return cached
  }

  const res = await fetch(`https://api.prayertimes.sg/api/prayer?zone=${zone}&date=${dateKey}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`MUIS prayer API error: ${res.status}`)
  const json = await res.json()

  // prayertimes.sg returns { data: [{ fajr, syuruk, zohor, asar, maghrib, isyak, ... }] }
  const entry = Array.isArray(json.data) ? json.data[0] : json.data
  if (!entry) throw new Error('No prayer data returned from prayertimes.sg')

  const d = new Date()
  const result: PrayerTimesResponse = {
    fajr: entry.fajr ?? entry.Fajr,
    sunrise: entry.syuruk ?? entry.Sunrise,
    dhuhr: entry.zohor ?? entry.Dhuhr,
    asr: entry.asar ?? entry.Asr,
    maghrib: entry.maghrib ?? entry.Maghrib,
    isha: entry.isyak ?? entry.Isha,
    date: {
      gregorian: {
        date: dateKey,
        month: { en: d.toLocaleString('en', { month: 'long' }) },
        year: String(d.getFullYear()),
        day: String(d.getDate()),
        weekday: { en: d.toLocaleString('en', { weekday: 'long' }) },
      },
      hijri: { date: '', month: { en: '', ar: '' }, year: '', day: '' },
    },
  }

  if (redis) await redis.set(cacheKey, result, { ex: 86400 })
  return result
}

export async function getPrayerTimes(
  lat: number,
  lng: number,
  dateStr?: string
): Promise<PrayerTimesResponse> {
  const source = process.env.PRAYER_TIMES_SOURCE
  if (source === 'muis') {
    const zone = process.env.PRAYER_TIMES_MUIS_ZONE ?? 'SG-1'
    try {
      return await getMuisPrayerTimes(zone)
    } catch (e) {
      console.error('MUIS prayer times failed, falling back to AlAdhan:', e)
    }
  }

  if (!dateStr) {
    const d = new Date(Date.now())
    dateStr = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`
  }

  const method = process.env.PRAYER_TIMES_METHOD ?? '11' // 11 = MUIS (Singapore); 2 = ISNA
  const res = await fetch(
    `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${lat}&longitude=${lng}&method=${method}`,
    { cache: 'no-store' }
  )

  if (!res.ok) throw new Error('Failed to fetch prayer times')
  const json = await res.json()
  const t = json.data.timings

  return {
    fajr: t.Fajr,
    sunrise: t.Sunrise,
    dhuhr: t.Dhuhr,
    asr: t.Asr,
    maghrib: t.Maghrib,
    isha: t.Isha,
    date: json.data.date,
  }
}

export function getNextPrayer(times: PrayerTimesResponse): string {
  const now = new Date()
  const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
  const labels: Record<string, string> = {
    fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
  }

  for (const prayer of prayers) {
    const [h, m] = times[prayer].split(':').map(Number)
    const prayerDate = new Date()
    prayerDate.setHours(h, m, 0, 0)
    if (now < prayerDate) return labels[prayer]
  }
  return 'Fajr'
}
