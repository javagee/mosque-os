import { Redis } from '@upstash/redis'
import type { Campaign, Coupon, Donor } from '@/types'
import type { DbProvider, CouponInsert, DonorInsert, CouponCounts, CampaignInsertData } from './types'

function getRedis() {
  return new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  })
}

// ── Key schema ────────────────────────────────────────────────────────────────
// [{MOSQUE_ID}:]campaign:{id}                     → Campaign JSON
// [{MOSQUE_ID}:]campaigns:active                  → Set of active campaign IDs
// [{MOSQUE_ID}:]coupon:{token}                    → Coupon JSON (includes campaign snapshot)
// [{MOSQUE_ID}:]campaign:{id}:coupon_tokens       → List of all coupon tokens
// [{MOSQUE_ID}:]campaign:{id}:coupons_redeemed    → INCR counter
// [{MOSQUE_ID}:]donor:{id}                        → Donor JSON
// [{MOSQUE_ID}:]donors:all                        → List of donor IDs (newest first)

// Empty when MOSQUE_ID unset — backward compatible with existing data
function mp() { return process.env.MOSQUE_ID ? `${process.env.MOSQUE_ID}:` : '' }

export class UpstashProvider implements DbProvider {
  private p: string
  constructor(prefix?: string) { this.p = prefix ?? mp() }
  async getCampaigns(): Promise<Campaign[]> {
    const redis = getRedis(); const p = this.p
    const ids = await redis.smembers(`${p}campaigns:active`)
    if (!ids.length) return []
    const campaigns = await Promise.all(ids.map((id) => redis.get<Campaign>(`${p}campaign:${id}`)))
    return campaigns
      .filter((c): c is Campaign => c !== null)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  async getAllCampaigns(): Promise<Campaign[]> {
    const redis = getRedis(); const p = this.p
    // Union campaigns:all (manually created) + campaigns:active (seeded) for backwards compat
    const [allIds, activeIds] = await Promise.all([
      redis.smembers(`${p}campaigns:all`),
      redis.smembers(`${p}campaigns:active`),
    ])
    const ids = [...new Set([...allIds, ...activeIds])]
    if (!ids.length) return []
    const campaigns = await Promise.all(ids.map((id) => redis.get<Campaign>(`${p}campaign:${id}`)))
    return campaigns
      .filter((c): c is Campaign => c !== null)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  async getCampaign(id: string): Promise<Campaign | null> {
    const redis = getRedis()
    return redis.get<Campaign>(`${this.p}campaign:${id}`)
  }

  async createCampaign(data: CampaignInsertData): Promise<Campaign> {
    const redis = getRedis(); const p = this.p
    const id = crypto.randomUUID()
    const campaign: Campaign = {
      id,
      name: data.name,
      merchant_name: data.merchant_name,
      description: data.description,
      coupon_price: data.coupon_price,
      currency: data.currency,
      total_coupons: data.total_coupons,
      coupons_sold: 0,
      redemption_end: data.redemption_end,
      image_url: data.image_url,
      active: data.active,
      created_at: new Date().toISOString(),
      campaign_type: data.campaign_type,
      mosque_split_pct: data.mosque_split_pct,
      merchant_pin: data.merchant_pin,
      delivery_threshold_qty: data.delivery_threshold_qty,
      packages: data.packages,
      weekly_target: data.weekly_target,
      denominations: data.denominations,
      progress_unit: data.progress_unit,
      show_progress: data.show_progress,
      campaign_target: data.campaign_target,
      target_history: data.target_history,
    }
    const ops: Promise<unknown>[] = [
      redis.set(`${p}campaign:${id}`, campaign),
      redis.sadd(`${p}campaigns:all`, id),
    ]
    if (data.active) ops.push(redis.sadd(`${p}campaigns:active`, id))
    await Promise.all(ops)
    return campaign
  }

  async updateCampaign(id: string, updates: Partial<CampaignInsertData>): Promise<Campaign | null> {
    const redis = getRedis(); const p = this.p
    const existing = await redis.get<Campaign>(`${p}campaign:${id}`)
    if (!existing) return null
    const updated: Campaign = { ...existing, ...updates }
    const ops: Promise<unknown>[] = [redis.set(`${p}campaign:${id}`, updated)]
    if (updates.active !== undefined) {
      if (updates.active) ops.push(redis.sadd(`${p}campaigns:active`, id))
      else ops.push(redis.srem(`${p}campaigns:active`, id))
    }
    await Promise.all(ops)
    return updated
  }

  async updateCampaignSoldCount(id: string, increment: number): Promise<void> {
    const redis = getRedis(); const p = this.p
    const campaign = await redis.get<Campaign>(`${p}campaign:${id}`)
    if (!campaign) return
    campaign.coupons_sold = (campaign.coupons_sold ?? 0) + increment
    await redis.set(`${p}campaign:${id}`, campaign)
  }

  async getCouponByToken(token: string): Promise<Coupon | null> {
    const redis = getRedis()
    return redis.get<Coupon>(`${this.p}coupon:${token}`)
  }

  async createCoupons(coupons: CouponInsert[], campaignSnapshot: Campaign): Promise<Coupon[]> {
    const redis = getRedis(); const p = this.p
    const now = new Date().toISOString()
    const created: Coupon[] = coupons.map((c) => ({
      ...c,
      id: crypto.randomUUID(),
      campaign_id: c.campaign_id,
      campaign: campaignSnapshot,
      created_at: now,
    }))

    await Promise.all(
      created.map((coupon) =>
        Promise.all([
          redis.set(`${p}coupon:${coupon.token}`, coupon),
          redis.lpush(`${p}campaign:${coupon.campaign_id}:coupon_tokens`, coupon.token),
        ])
      )
    )

    return created
  }

  async redeemCoupon(token: string, outlet: string | null): Promise<Coupon | null> {
    const redis = getRedis(); const p = this.p
    // Pass prefix as ARGV[3] so Lua can construct dynamic keys with the same namespace
    const script = `
      local raw = redis.call('GET', KEYS[1])
      if raw == false then return nil end
      local c = cjson.decode(raw)
      if c['status'] ~= 'active' then return false end
      c['status'] = 'redeemed'
      c['redeemed_at'] = ARGV[1]
      if ARGV[2] ~= '' then c['redeemed_outlet'] = ARGV[2] end
      redis.call('SET', KEYS[1], cjson.encode(c))
      redis.call('INCR', ARGV[3] .. 'campaign:' .. c['campaign_id'] .. ':coupons_redeemed')
      redis.call('SADD', ARGV[3] .. 'coupons:redeemed', c['token'])
      return cjson.encode(c)
    `
    const result = await redis.eval(script, [`${p}coupon:${token}`], [new Date().toISOString(), outlet ?? '', p])
    if (!result) return null
    return typeof result === 'string' ? JSON.parse(result) : null
  }

  async getRedeemedCoupons(): Promise<Coupon[]> {
    const redis = getRedis(); const p = this.p
    const tokens = await redis.smembers(`${p}coupons:redeemed`)
    if (!tokens.length) return []
    const coupons = await Promise.all(tokens.map(t => redis.get<Coupon>(`${p}coupon:${t}`)))
    return coupons
      .filter((c): c is Coupon => c !== null)
      .sort((a, b) => new Date(b.redeemed_at ?? b.created_at).getTime() - new Date(a.redeemed_at ?? a.created_at).getTime())
  }

  async markCouponsSettled(tokens: string[]): Promise<void> {
    const redis = getRedis(); const p = this.p
    const now = new Date().toISOString()
    await Promise.all(tokens.map(async token => {
      const coupon = await redis.get<Coupon>(`${p}coupon:${token}`)
      if (coupon) await redis.set(`${p}coupon:${token}`, { ...coupon, merchant_settled: true, merchant_settled_at: now })
    }))
  }

  async getCouponCountsByCampaign(campaignIds: string[]): Promise<Record<string, CouponCounts>> {
    const redis = getRedis(); const p = this.p
    const counts: Record<string, CouponCounts> = {}
    await Promise.all(
      campaignIds.map(async (id) => {
        const [total, redeemed] = await Promise.all([
          redis.llen(`${p}campaign:${id}:coupon_tokens`),
          redis.get<number>(`${p}campaign:${id}:coupons_redeemed`).then((v) => v ?? 0),
        ])
        counts[id] = { total, redeemed }
      })
    )
    return counts
  }

  async countCouponsForCampaign(campaignId: string): Promise<number> {
    const redis = getRedis()
    return redis.llen(`${this.p}campaign:${campaignId}:coupon_tokens`)
  }

  async getDonors(): Promise<Donor[]> {
    const redis = getRedis(); const p = this.p
    const ids = await redis.lrange(`${p}donors:all`, 0, 99)
    if (!ids.length) return []
    const donors = await Promise.all(ids.map((id) => redis.get<Donor>(`${p}donor:${id}`)))
    return donors.filter((d): d is Donor => d !== null)
  }

  async createDonor(donor: DonorInsert): Promise<void> {
    const redis = getRedis(); const p = this.p
    const id = crypto.randomUUID()
    const record: Donor = {
      id,
      ...donor,
      category: donor.category as Donor['category'],
      type: donor.type as Donor['type'],
      created_at: new Date().toISOString(),
    }
    await Promise.all([
      redis.set(`${p}donor:${id}`, record),
      redis.lpush(`${p}donors:all`, id),
    ])
  }
}
