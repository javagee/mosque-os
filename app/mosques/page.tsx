import { MOSQUES_SG } from '@/lib/mosques-sg'
import MosquesClient from './MosquesClient'

export const metadata = {
  title: 'Find Mosques — Imara',
  description: 'Find participating mosques on the Imara platform across Singapore.',
}

export default function MosquesPage() {
  return <MosquesClient mosques={MOSQUES_SG} />
}
