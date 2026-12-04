export type District = 'North' | 'East' | 'South' | 'West'

export interface MosqueSG {
  id: string
  name: string
  district: District
  lat: number
  lng: number
  /** If on Imara platform, the full URL of their microsite */
  imara_url?: string
  /** Short description for directory listing */
  area?: string
}

export const MOSQUES_SG: MosqueSG[] = [
  // ── North (16) ────────────────────────────────────────────────────────────
  { id: 'abdul-hamid-kampung-pasiran', name: 'Abdul Hamid Kampung Pasiran', district: 'North', lat: 1.4189, lng: 103.8294, area: 'Yishun' },
  { id: 'ahmad-ibrahim',               name: 'Ahmad Ibrahim',               district: 'North', lat: 1.4350, lng: 103.7850, area: 'Woodlands' },
  { id: 'al-istiqamah',                name: 'Al-Istiqamah',                district: 'North', lat: 1.3882, lng: 103.8441, area: 'Bishan' },
  { id: 'al-muttaqin',                 name: 'Al-Muttaqin',                 district: 'North', lat: 1.3775, lng: 103.8656, area: 'Ang Mo Kio' },
  { id: 'alkaff-upper-serangoon',      name: 'Alkaff Upper Serangoon',      district: 'North', lat: 1.3568, lng: 103.8732, area: 'Serangoon' },
  { id: 'an-nahdhah',                  name: 'An-Nahdhah',                  district: 'North', lat: 1.3843, lng: 103.8192, area: 'Bukit Panjang' },
  { id: 'an-nur',                      name: 'An-Nur',                      district: 'North', lat: 1.3764, lng: 103.8484, area: 'Woodlands' },
  { id: 'assyafaah',                   name: 'Assyafaah',                   district: 'North', lat: 1.4330, lng: 103.7869, area: 'Sembawang' },
  { id: 'darul-makmur',                name: 'Darul Makmur',                district: 'North', lat: 1.3990, lng: 103.8064, area: 'Yishun' },
  { id: 'en-naeem',                    name: 'En-Naeem',                    district: 'North', lat: 1.4293, lng: 103.8341, area: 'Yishun' },
  { id: 'haji-yusoff',                 name: 'Haji Yusoff',                 district: 'North', lat: 1.3621, lng: 103.8701, area: 'Toa Payoh' },
  { id: 'hajjah-rahimabi-kebun-limau', name: 'Hajjah Rahimabi Kebun Limau', district: 'North', lat: 1.3684, lng: 103.8622, area: 'Toa Payoh' },
  { id: 'omar-kampong-java',           name: 'Omar Kampong Java',           district: 'North', lat: 1.3072, lng: 103.8572, area: 'Jalan Besar' },
  { id: 'petempatan-melayu-sembawang', name: 'Petempatan Melayu Sembawang', district: 'North', lat: 1.4461, lng: 103.8268, area: 'Sembawang' },
  { id: 'taman-jurong',                name: 'Taman Jurong',                district: 'North', lat: 1.3471, lng: 103.7244, area: 'Jurong East' },
  { id: 'yusof-ishak',                 name: 'Yusof Ishak',                 district: 'North', lat: 1.3376, lng: 103.7462, area: 'Clementi' },

  // ── East (18) ─────────────────────────────────────────────────────────────
  { id: 'abdul-aleem-siddique',        name: 'Abdul Aleem Siddique',        district: 'East',  lat: 1.3192, lng: 103.9045, area: 'Tampines' },
  { id: 'al-abdul-razak',              name: 'Al-Abdul Razak',              district: 'East',  lat: 1.3762, lng: 103.9325, area: 'Pasir Ris' },
  { id: 'al-ansar',                    name: 'Al-Ansar',                    district: 'East',  lat: 1.3250, lng: 103.9240, area: 'Bedok' },
  { id: 'al-islah',                    name: 'Al-Islah',                    district: 'East',  lat: 1.3818, lng: 103.9065, area: 'Punggol' },
  { id: 'al-istighfar',                name: 'Al-Istighfar',                district: 'East',  lat: 1.3368, lng: 103.9680, area: 'Pasir Ris' },
  { id: 'al-mawaddah',                 name: 'Al-Mawaddah',                 district: 'East',  lat: 1.3611, lng: 103.9039, area: 'Sengkang' },
  { id: 'al-taqua',                    name: 'Al-Taqua',                    district: 'East',  lat: 1.3462, lng: 103.9444, area: 'Tampines' },
  { id: 'alkaff-kampung-melayu',       name: 'Alkaff Kampung Melayu',       district: 'East',  lat: 1.3059, lng: 103.8972, area: 'Paya Lebar' },
  { id: 'darul-aman',                  name: 'Darul Aman',                  district: 'East',  lat: 1.3225, lng: 103.9437, area: 'Bedok' },
  { id: 'darul-ghufran',               name: 'Darul Ghufran',               district: 'East',  lat: 1.3471, lng: 103.9479, area: 'Tampines' },
  { id: 'haji-mohd-salleh-geylang',    name: 'Haji Mohd Salleh (Geylang)', district: 'East',  lat: 1.3159, lng: 103.8812, area: 'Geylang' },
  { id: 'kampung-siglap',              name: 'Kampung Siglap',              district: 'East',  lat: 1.3109, lng: 103.9220, area: 'East Coast' },
  { id: 'kassim',                      name: 'Kassim',                      district: 'East',  lat: 1.3135, lng: 103.8974, area: 'Geylang' },
  { id: 'khadijah',                    name: 'Khadijah',                    district: 'East',  lat: 1.3268, lng: 103.9025, area: 'Geylang' },
  { id: 'khalid',                      name: 'Khalid',                      district: 'East',  lat: 1.3061, lng: 103.8775, area: 'Geylang' },
  { id: 'mydin',                       name: 'Mydin',                       district: 'East',  lat: 1.3620, lng: 103.9268, area: 'Sengkang' },
  { id: 'omar-salmah',                 name: 'Omar Salmah',                 district: 'East',  lat: 1.3450, lng: 103.9382, area: 'Tampines' },
  { id: 'ustaz-mohd-ali',              name: 'Ustaz Mohd Ali',              district: 'East',  lat: 1.3389, lng: 103.9321, area: 'Tampines' },

  // ── South (20) ────────────────────────────────────────────────────────────
  { id: 'al-amin',                     name: 'Al-Amin',                     district: 'South', lat: 1.2860, lng: 103.8120, area: 'Queenstown' },
  { id: 'al-falah',                    name: 'Al-Falah',                    district: 'South', lat: 1.3261, lng: 103.8420, area: 'Buona Vista' },
  { id: 'angullia',                    name: 'Angullia',                    district: 'South', lat: 1.3045, lng: 103.8290, area: 'Orchard', imara_url: 'https://angullia.imara.sg' },
  { id: 'baalwie',                     name: "Ba'alwie",                    district: 'South', lat: 1.3062, lng: 103.8440, area: 'Newton' },
  { id: 'bencoolen',                   name: 'Bencoolen',                   district: 'South', lat: 1.2982, lng: 103.8481, area: 'Bencoolen' },
  { id: 'burhani',                     name: 'Burhani',                     district: 'South', lat: 1.3040, lng: 103.8300, area: 'Orchard' },
  { id: 'haji-muhammad-salleh-palmer', name: 'Haji Muhammad Salleh (Palmer)', district: 'South', lat: 1.2731, lng: 103.8188, area: 'Alexandra' },
  { id: 'hajjah-fatimah',              name: 'Hajjah Fatimah',              district: 'South', lat: 1.3025, lng: 103.8597, area: 'Jalan Sultan' },
  { id: 'jamae-chulia',                name: 'Jamae Chulia',                district: 'South', lat: 1.2851, lng: 103.8481, area: 'Chinatown' },
  { id: 'jamek-queenstown',            name: 'Jamek Queenstown',            district: 'South', lat: 1.2965, lng: 103.8072, area: 'Queenstown' },
  { id: 'jamiyah-ar-rabitah',          name: 'Jamiyah Ar-Rabitah',          district: 'South', lat: 1.3040, lng: 103.8160, area: 'Tanglin' },
  { id: 'kampong-delta',               name: 'Kampong Delta',               district: 'South', lat: 1.2830, lng: 103.8260, area: 'Tiong Bahru' },
  { id: 'malabar',                     name: 'Malabar',                     district: 'South', lat: 1.3030, lng: 103.8560, area: 'Jalan Kubor' },
  { id: 'moulana-mohd-ali',            name: 'Moulana Mohd Ali',            district: 'South', lat: 1.3120, lng: 103.8655, area: 'Lavender' },
  { id: 'mujahidin',                   name: 'Mujahidin',                   district: 'South', lat: 1.3060, lng: 103.7960, area: 'Queenstown' },
  { id: 'omar-kampong-melaka',         name: 'Omar Kampong Melaka',         district: 'South', lat: 1.2851, lng: 103.8481, area: 'Chinatown' },
  { id: 'sultan',                      name: 'Sultan',                      district: 'South', lat: 1.3043, lng: 103.8599, area: 'Arab Street' },
  { id: 'taha',                        name: 'Taha',                        district: 'South', lat: 1.3192, lng: 103.8718, area: 'Lorong Ah Soo' },
  { id: 'tentera-di-raja',             name: 'Tentera Di Raja',             district: 'South', lat: 1.2690, lng: 103.8191, area: 'Pasir Panjang' },
  { id: 'wak-tanjong',                 name: 'Wak Tanjong',                 district: 'South', lat: 1.2740, lng: 103.8120, area: 'Telok Blangah' },

  // ── West (15) ─────────────────────────────────────────────────────────────
  { id: 'ahmad-west',                  name: 'Ahmad',                       district: 'West',  lat: 1.3610, lng: 103.7050, area: 'Choa Chu Kang' },
  { id: 'al-firdaus',                  name: 'Al-Firdaus',                  district: 'West',  lat: 1.3471, lng: 103.6894, area: 'Jurong West' },
  { id: 'al-huda',                     name: 'Al-Huda',                     district: 'West',  lat: 1.3730, lng: 103.7191, area: 'Bukit Panjang' },
  { id: 'al-iman',                     name: 'Al-Iman',                     district: 'West',  lat: 1.3429, lng: 103.7124, area: 'Jurong East' },
  { id: 'al-khair',                    name: 'Al-Khair',                    district: 'West',  lat: 1.3389, lng: 103.7311, area: 'Clementi' },
  { id: 'al-mukminin',                 name: 'Al-Mukminin',                 district: 'West',  lat: 1.3272, lng: 103.7042, area: 'Jurong West' },
  { id: 'al-noor',                     name: 'Al-Noor',                     district: 'West',  lat: 1.3419, lng: 103.6980, area: 'Jurong West', imara_url: 'https://mosque-os-ai.vercel.app' },
  { id: 'ar-raudhah',                  name: 'Ar-Raudhah',                  district: 'West',  lat: 1.3581, lng: 103.7421, area: 'Bukit Batok' },
  { id: 'assyakirin',                  name: 'Assyakirin',                  district: 'West',  lat: 1.3362, lng: 103.7449, area: 'Bukit Gombak' },
  { id: 'darussalam',                  name: 'Darussalam',                  district: 'West',  lat: 1.3505, lng: 103.7232, area: 'Jurong East' },
  { id: 'hang-jebat',                  name: 'Hang Jebat',                  district: 'West',  lat: 1.3362, lng: 103.7069, area: 'Jurong West' },
  { id: 'hasanah',                     name: 'Hasanah',                     district: 'West',  lat: 1.3843, lng: 103.7462, area: 'Bukit Panjang' },
  { id: 'hussain-sulaiman',            name: 'Hussain Sulaiman',            district: 'West',  lat: 1.3271, lng: 103.6871, area: 'Jurong West' },
  { id: 'maarof',                      name: 'Maarof',                      district: 'West',  lat: 1.3192, lng: 103.7980, area: 'Queensway' },
  { id: 'pulau-bukom',                 name: 'Pulau Bukom',                 district: 'West',  lat: 1.2282, lng: 103.7580, area: 'Sentosa / Islands' },
]

export const DISTRICTS: District[] = ['North', 'East', 'South', 'West']

export const DISTRICT_MOSQUE_COUNTS: Record<District, number> = {
  North: 16, East: 18, South: 20, West: 15,
}

/** Approximate SVG polygon points for each district (viewBox 0 0 400 400) */
export const DISTRICT_PATHS: Record<District, string> = {
  North:  'M80,20 L200,20 L240,80 L200,140 L120,160 L60,120 Z',
  East:   'M200,20 L340,60 L380,160 L320,220 L240,180 L200,140 L240,80 Z',
  South:  'M60,120 L120,160 L200,140 L240,180 L240,280 L200,340 L100,340 L40,260 L40,180 Z',
  West:   'M40,80 L80,20 L200,20 L240,80 L200,140 L120,160 L60,120 L40,180 L40,80 Z',
}
