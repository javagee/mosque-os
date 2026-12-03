'use client'

import { useState, useEffect, useCallback } from 'react'
import type { BasketItem } from '@/types'

const KEY = 'imara_cart'

function readCart(): BasketItem[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

function writeCart(items: BasketItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items))
}

export function useCart() {
  const [items, setItems] = useState<BasketItem[]>([])

  useEffect(() => {
    setItems(readCart())
    const handler = () => setItems(readCart())
    window.addEventListener('imara_cart_updated', handler)
    return () => window.removeEventListener('imara_cart_updated', handler)
  }, [])

  const broadcast = useCallback(() => {
    window.dispatchEvent(new Event('imara_cart_updated'))
  }, [])

  const addItem = useCallback((item: BasketItem) => {
    const current = readCart()
    const idx = current.findIndex(
      i => i.campaign_id === item.campaign_id && i.package_label === item.package_label && i.denomination === item.denomination
    )
    let updated: BasketItem[]
    if (idx >= 0) {
      updated = current.map((i, n) => n === idx ? { ...i, quantity: i.quantity + item.quantity } : i)
    } else {
      updated = [...current, item]
    }
    writeCart(updated)
    setItems(updated)
    broadcast()
  }, [broadcast])

  const removeItem = useCallback((campaignId: string, packageLabel?: string, denomination?: number) => {
    const updated = readCart().filter(
      i => !(i.campaign_id === campaignId && i.package_label === packageLabel && i.denomination === denomination)
    )
    writeCart(updated)
    setItems(updated)
    broadcast()
  }, [broadcast])

  const clearCart = useCallback(() => {
    writeCart([])
    setItems([])
    broadcast()
  }, [broadcast])

  const total = items.reduce((s, i) => s + i.unit_price * i.quantity, 0)

  return { items, addItem, removeItem, clearCart, total }
}
