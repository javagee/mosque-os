import { MOSQUES_SG } from '@/lib/mosques-sg'
import MosquesClient from './MosquesClient'

export const metadata = {
  title: 'Find Mosques — Imara',
  description: 'Find participating mosques on the Imara platform across Singapore.',
}

export default function MosquesPage() {
  const now = new Date()
  // If month >= Sep, next year's Ramadan is the upcoming one
  const ramadanYear = now.getMonth() >= 8 ? now.getFullYear() + 1 : now.getFullYear()
  return <MosquesClient mosques={MOSQUES_SG} ramadanYear={ramadanYear} />
}
