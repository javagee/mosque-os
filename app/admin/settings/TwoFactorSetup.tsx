'use client'

import { useState } from 'react'
import Image from 'next/image'

export default function TwoFactorSetup({ enabled }: { enabled: boolean }) {
  const [step, setStep] = useState<'idle' | 'setup' | 'disable'>('idle')
  const [qr, setQr] = useState('')
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [disableCode, setDisableCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isEnabled, setIsEnabled] = useState(enabled)

  async function startSetup() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/auth/totp/setup')
      const data = await res.json()
      if (data.already_enabled) { setIsEnabled(true); return }
      setQr(data.qr)
      setSecret(data.secret)
      setStep('setup')
    } catch {
      setError('Failed to start setup')
    } finally {
      setLoading(false)
    }
  }

  async function confirmSetup(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from Google Authenticator'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/admin/auth/totp/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const data = await res.json()
      if (res.ok) {
        setIsEnabled(true)
        setStep('idle')
        setQr('')
        setSecret('')
        setCode('')
      } else {
        setError(data.error ?? 'Incorrect code — try again')
        setCode('')
      }
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function disable2FA(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\d{6}$/.test(disableCode)) { setError('Enter the 6-digit code to confirm'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/admin/auth/totp/setup', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: disableCode }),
      })
      const data = await res.json()
      if (res.ok) {
        setIsEnabled(false)
        setStep('idle')
        setDisableCode('')
      } else {
        setError(data.error ?? 'Incorrect code')
        setDisableCode('')
      }
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (isEnabled && step === 'idle') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-green-800">2FA is active</p>
            <p className="text-xs text-green-600 mt-0.5">Your admin login is protected with Google Authenticator</p>
          </div>
        </div>
        <button
          onClick={() => { setStep('disable'); setError('') }}
          className="text-sm text-red-500 hover:text-red-700 font-semibold transition-colors"
        >
          Disable 2FA
        </button>
      </div>
    )
  }

  if (step === 'disable') {
    return (
      <form onSubmit={disable2FA} className="space-y-4">
        <p className="text-sm text-gray-600">Enter your current authenticator code to confirm disabling 2FA.</p>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={disableCode}
          onChange={e => { setDisableCode(e.target.value.replace(/\D/g, '')); setError('') }}
          placeholder="000000"
          className="w-full px-4 py-3 text-xl text-center tracking-widest border border-gray-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-red-300"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={loading || disableCode.length !== 6}
            className="px-5 py-2.5 bg-red-600 text-white text-sm font-semibold rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors">
            {loading ? 'Disabling…' : 'Disable 2FA'}
          </button>
          <button type="button" onClick={() => { setStep('idle'); setError('') }}
            className="px-5 py-2.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    )
  }

  if (step === 'setup') {
    return (
      <div className="space-y-5">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-800">Step 1 — Install Google Authenticator</p>
          <p className="text-sm text-gray-500">Download it free from the App Store or Google Play if you don&apos;t have it yet.</p>
          <div className="flex gap-3 mt-2">
            <a href="https://apps.apple.com/app/google-authenticator/id388497605" target="_blank" rel="noopener noreferrer"
              className="text-xs text-[#1A3D2B] font-semibold underline">App Store →</a>
            <a href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2" target="_blank" rel="noopener noreferrer"
              className="text-xs text-[#1A3D2B] font-semibold underline">Google Play →</a>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-800">Step 2 — Scan this QR code</p>
          <p className="text-sm text-gray-500">Open Google Authenticator → tap <strong>+</strong> → Scan a QR code.</p>
          {qr && (
            <div className="mt-3 inline-block p-3 bg-white border border-gray-200 rounded-xl">
              <Image src={qr} alt="2FA QR Code" width={180} height={180} />
            </div>
          )}
          <details className="mt-2">
            <summary className="text-xs text-gray-400 cursor-pointer select-none">Can&apos;t scan? Enter code manually</summary>
            <p className="mt-1 font-mono text-sm bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 tracking-widest break-all">{secret}</p>
          </details>
        </div>

        <form onSubmit={confirmSetup} className="space-y-3">
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-1">Step 3 — Enter the 6-digit code to confirm</p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError('') }}
              placeholder="000000"
              className="w-full px-4 py-3 text-xl text-center tracking-widest border border-gray-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={loading || code.length !== 6}
              className="px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-50 transition-colors">
              {loading ? 'Verifying…' : 'Activate 2FA'}
            </button>
            <button type="button" onClick={() => { setStep('idle'); setError('') }}
              className="px-5 py-2.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    )
  }

  // idle, not enabled
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div>
          <p className="text-sm font-semibold text-amber-800">2FA not enabled</p>
          <p className="text-xs text-amber-700 mt-0.5">Your admin is protected by password only. Enable 2FA for stronger security.</p>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={startSetup}
        disabled={loading}
        className="px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-50 transition-colors"
      >
        {loading ? 'Setting up…' : 'Enable Google Authenticator'}
      </button>
    </div>
  )
}
