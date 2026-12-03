'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/lib/hooks/useCart'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

export default function CartPage() {
  const router = useRouter()
  const { items, removeItem, clearCart, total } = useCart()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  async function handleCheckout() {
    const e: typeof errors = {}
    if (!name.trim()) e.name = 'Please enter your name'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Please enter a valid email'
    if (Object.keys(e).length) { setErrors(e); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/basket/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buyer_name: name.trim(), buyer_email: email.trim().toLowerCase(), items }),
      })
      const { reference, error } = await res.json()
      if (error) { alert(error); setSubmitting(false); return }
      clearCart()
      router.push(`/pay/${reference}`)
    } catch {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-2xl font-bold text-[#1A3D2B]">Your basket is empty</p>
        <p className="text-sm text-gray-500">Add items from campaign pages.</p>
        <Link href="/campaigns" className="px-5 py-2.5 bg-[#1A3D2B] text-white rounded-xl font-semibold text-sm hover:bg-[#2D6A4F] transition-colors">
          Browse campaigns
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <nav className="bg-[#1A3D2B] sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex flex-col leading-none">
            <span className="text-base font-bold text-white tracking-tight">Imara</span>
            <span className="text-[10px] text-green-300/70 font-medium">Basket</span>
          </Link>
          <Link href="/campaigns" className="text-sm text-green-200/70 hover:text-white transition-colors">
            + Add more
          </Link>
        </div>
      </nav>

      <div className="max-w-lg mx-auto px-4 py-10 space-y-4">
        <h1 className="text-2xl font-bold text-[#1A3D2B]">Your basket</h1>

        {/* Items */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-50">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">{item.campaign_name}</p>
                {item.package_label && <p className="text-xs text-gray-400">{item.package_label}</p>}
                {item.denomination && <p className="text-xs text-gray-400">{sgd(item.denomination)}</p>}
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#1A3D2B]">{sgd(item.unit_price * item.quantity)}</p>
                {item.quantity > 1 && <p className="text-xs text-gray-400">{item.quantity} × {sgd(item.unit_price)}</p>}
              </div>
              <button
                onClick={() => removeItem(item.campaign_id, item.package_label, item.denomination)}
                className="text-gray-300 hover:text-red-400 font-bold text-lg ml-1"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="bg-[#1A3D2B] rounded-2xl p-4 flex justify-between items-center text-white">
          <span className="font-semibold">Total</span>
          <span className="text-xl font-bold text-[#C9A84C]">{sgd(total)}</span>
        </div>

        {/* Buyer details */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-bold text-gray-700">Your details</h2>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Full name</label>
            <input
              value={name}
              onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: undefined })) }}
              placeholder="Ahmad bin Abdullah"
              className={`w-full text-sm px-4 py-3 rounded-xl border focus:outline-none focus:border-[#1A3D2B] bg-[#FAFAFA] ${errors.name ? 'border-red-400' : 'border-gray-200'}`}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: undefined })) }}
              placeholder="ahmad@example.com"
              className={`w-full text-sm px-4 py-3 rounded-xl border focus:outline-none focus:border-[#1A3D2B] bg-[#FAFAFA] ${errors.email ? 'border-red-400' : 'border-gray-200'}`}
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
        </div>

        <button
          onClick={handleCheckout}
          disabled={submitting}
          className="w-full py-4 rounded-2xl bg-[#C9A84C] text-[#1A3D2B] font-bold text-base hover:bg-[#D4B865] disabled:opacity-50 transition-colors shadow-sm"
        >
          {submitting ? 'Creating order…' : `Pay with PayNow · ${sgd(total)}`}
        </button>

        <button
          onClick={clearCart}
          className="w-full py-2.5 text-sm text-gray-400 hover:text-red-500 transition-colors"
        >
          Clear basket
        </button>

        <p className="text-xs text-center text-gray-400">
          One PayNow transfer for all items · Zero fees · Confirmation emailed after verification
        </p>
      </div>
    </div>
  )
}
