// TOTP (RFC 6238) using Node.js built-in crypto. Compatible with Google Authenticator.
import { createHmac, randomBytes } from 'crypto'

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function b32decode(s: string): Buffer {
  const str = s.toUpperCase().replace(/=+$/, '')
  let bits = 0, value = 0
  const out: number[] = []
  for (const ch of str) {
    const idx = B32.indexOf(ch)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8 }
  }
  return Buffer.from(out)
}

function b32encode(buf: Buffer): string {
  let bits = 0, value = 0, out = ''
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5 }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

function hotp(secret: string, counter: number): string {
  const key = b32decode(secret)
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const digest = createHmac('sha1', key).update(buf).digest()
  const offset = digest[digest.length - 1] & 0xf
  const code = ((digest[offset] & 0x7f) << 24 | (digest[offset + 1] & 0xff) << 16 |
    (digest[offset + 2] & 0xff) << 8 | (digest[offset + 3] & 0xff)) % 1_000_000
  return String(code).padStart(6, '0')
}

export function generateSecret(): string {
  return b32encode(randomBytes(20))
}

export function totpVerify(token: string, secret: string, timeStep = 30, window = 1): boolean {
  const counter = Math.floor(Date.now() / 1000 / timeStep)
  for (let i = -window; i <= window; i++) {
    if (hotp(secret, counter + i) === token) return true
  }
  return false
}
