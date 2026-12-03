'use client'

import { useState } from 'react'
import { useCart } from '@/lib/hooks/useCart'
import type { Campaign } from '@/types'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

export default function AddToBasketButton({ campaign }: { campaign: Campaign }) {
  const { addItem, items } = useCart()
  const [added, setAdded] = useState(false)
  const [selectedPkg, setSelectedPkg] = useState(campaign.packages?.[0]?.label ?? '')

  const cartCount = items.reduce((s, i) => s + i.quantity, 0)

  function handleAdd() {
    const pkg = campaign.packages?.find(p => p.label === selectedPkg)
    const unitPrice = pkg ? pkg.amount : campaign.coupon_price
    addItem({
      campaign_id: campaign.id,
      campaign_name: campaign.name,
      package_label: pkg?.label,
      quantity: 1,
      unit_price: unitPrice,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  if (campaign.campaign_type === 'recurring_weekly') return null  // use denomination buttons instead

  return (
    <div className="mt-3 space-y-2">
      {campaign.campaign_type === 'tiered' && campaign.packages && (
        <select
          value={selectedPkg}
          onChange={e => setSelectedPkg(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-[#1A3D2B]"
        >
          {campaign.packages.map(p => (
            <option key={p.label} value={p.label}>{p.label} — {sgd(p.amount)}</option>
          ))}
        </select>
      )}
      <div className="flex gap-2">
        <button
          onClick={handleAdd}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            added
              ? 'bg-emerald-600 text-white'
              : 'border-2 border-[#1A3D2B] text-[#1A3D2B] hover:bg-[#1A3D2B] hover:text-white'
          }`}
        >
          {added ? '✓ Added to basket' : 'Add to basket'}
        </button>
        {cartCount > 0 && (
          <a
            href="/cart"
            className="px-4 py-2.5 rounded-xl bg-[#C9A84C] text-[#1A3D2B] font-bold text-sm hover:bg-[#D4B865] transition-colors whitespace-nowrap"
          >
            Basket ({cartCount})
          </a>
        )}
      </div>
    </div>
  )
}
