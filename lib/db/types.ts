import type { Campaign, Coupon, Donor } from '@/types'

export interface CouponInsert {
  token: string
  serial_number: string
  campaign_id: string
  buyer_name: string
  buyer_email: string
  stripe_session_id: string
  status: 'active'
}

export interface DonorInsert {
  name: string
  email: string
  amount: number
  currency: string
  category: string
  type: string
  stripe_session_id: string
  stripe_customer_id?: string | null
  stripe_subscription_id?: string | null
}

export interface CouponCounts {
  total: number
  redeemed: number
}

export interface CampaignInsertData {
  name: string
  merchant_name: string
  description?: string
  coupon_price: number
  currency: string
  total_coupons?: number
  redemption_end?: string
  image_url?: string
  active: boolean
  campaign_type?: import('@/types').CampaignType
  mosque_split_pct?: number
  merchant_pin?: string
  delivery_threshold_qty?: number
  packages?: import('@/types').CampaignPackage[]
  weekly_target?: number
  denominations?: number[]
  progress_unit?: import('@/types').ProgressUnit
  show_progress?: boolean
  campaign_target?: number
  target_history?: import('@/types').TargetHistoryEntry[]
}

export interface DbProvider {
  // Campaigns
  getCampaigns(): Promise<Campaign[]>
  getAllCampaigns(): Promise<Campaign[]>
  getCampaign(id: string): Promise<Campaign | null>
  createCampaign(data: CampaignInsertData): Promise<Campaign>
  updateCampaign(id: string, updates: Partial<CampaignInsertData>): Promise<Campaign | null>
  updateCampaignSoldCount(id: string, increment: number): Promise<void>

  // Coupons
  getCouponByToken(token: string): Promise<Coupon | null>
  createCoupons(coupons: CouponInsert[], campaignSnapshot: Campaign): Promise<Coupon[]>
  redeemCoupon(token: string, outlet: string | null): Promise<Coupon | null>
  getCouponCountsByCampaign(campaignIds: string[]): Promise<Record<string, CouponCounts>>
  countCouponsForCampaign(campaignId: string): Promise<number>

  // Settlement
  getRedeemedCoupons(): Promise<Coupon[]>
  markCouponsSettled(tokens: string[]): Promise<void>

  // Donors
  getDonors(): Promise<Donor[]>
  createDonor(donor: DonorInsert): Promise<void>
}
