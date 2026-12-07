export type District = 'North' | 'East' | 'South' | 'West'

export interface MosqueSG {
  id: string
  name: string
  district: District
  lat: number
  lng: number
  /** If on Imara platform, the full URL of their microsite */
  imara_url?: string
  /** Short locality label for directory listing */
  area?: string
  /** Redis key prefix for this mosque's tenant data ('' = platform default, undefined = not on platform) */
  redis_prefix?: string
}

// Source: MUIS 2026 mosque directory (North 16 · East 18 · South 21 · West 16)
// Plus Al-Noor as the platform demo instance (West, total West = 17)
export const MOSQUES_SG: MosqueSG[] = [

  // ── North (16) ──────────────────────────────────────────────────────────────
  { id: 'abdul-hamid-kampung-pasiran', name: 'Abdul Hamid Kampung Pasiran', district: 'North', lat: 1.4189, lng: 103.8294, area: 'Novena' },
  { id: 'ahmad-ibrahim',               name: 'Ahmad Ibrahim',               district: 'North', lat: 1.4420, lng: 103.8180, area: 'Sembawang' },
  { id: 'al-istiqamah',                name: 'Al-Istiqamah',                district: 'North', lat: 1.3882, lng: 103.8441, area: 'Serangoon North' },
  { id: 'al-muttaqin',                 name: 'Al-Muttaqin',                 district: 'North', lat: 1.3775, lng: 103.8656, area: 'Ang Mo Kio' },
  { id: 'alkaff-upper-serangoon',      name: 'Alkaff Upper Serangoon',      district: 'North', lat: 1.3568, lng: 103.8732, area: 'Potong Pasir' },
  { id: 'an-nahdhah',                  name: 'An-Nahdhah',                  district: 'North', lat: 1.3843, lng: 103.8192, area: 'Bishan' },
  { id: 'an-nur',                      name: 'An-Nur',                      district: 'North', lat: 1.4480, lng: 103.8160, area: 'Marsiling' },
  { id: 'assyafaah',                   name: 'Assyafaah',                   district: 'North', lat: 1.4330, lng: 103.7869, area: 'Sembawang' },
  { id: 'darul-makmur',                name: 'Darul Makmur',                district: 'North', lat: 1.3990, lng: 103.8064, area: 'Yishun' },
  { id: 'en-naeem',                    name: 'En-Naeem',                    district: 'North', lat: 1.3733, lng: 103.8865, area: 'Hougang' },
  { id: 'haji-yusoff',                 name: 'Haji Yusoff',                 district: 'North', lat: 1.3621, lng: 103.8701, area: 'Upper Serangoon' },
  { id: 'hajjah-rahimabi-kebun-limau', name: 'Hajjah Rahimabi Kebun Limau', district: 'North', lat: 1.3684, lng: 103.8622, area: 'Whampoa' },
  { id: 'muhajirin',                   name: 'Muhajirin',                   district: 'North', lat: 1.3368, lng: 103.8420, area: 'Braddell' },
  { id: 'omar-salmah',                 name: 'Omar Salmah',                 district: 'North', lat: 1.3250, lng: 103.8268, area: 'Mount Pleasant' },
  { id: 'petempatan-melayu-sembawang', name: 'Petempatan Melayu Sembawang', district: 'North', lat: 1.4461, lng: 103.8268, area: 'Sembawang' },
  { id: 'yusof-ishak',                 name: 'Yusof Ishak',                 district: 'North', lat: 1.3600, lng: 103.7580, area: 'Woodlands' },

  // ── East (18) ───────────────────────────────────────────────────────────────
  { id: 'abdul-aleem-siddique',        name: 'Abdul Aleem Siddique',        district: 'East',  lat: 1.3192, lng: 103.9045, area: 'Telok Kurau' },
  { id: 'al-abdul-razak',              name: 'Al-Abdul Razak',              district: 'East',  lat: 1.3192, lng: 103.8945, area: 'Eunos' },
  { id: 'al-ansar',                    name: 'Al-Ansar',                    district: 'East',  lat: 1.3250, lng: 103.9240, area: 'Bedok North' },
  { id: 'al-islah',                    name: 'Al-Islah',                    district: 'East',  lat: 1.3818, lng: 103.9065, area: 'Punggol' },
  { id: 'al-istighfar',                name: 'Al-Istighfar',                district: 'East',  lat: 1.3368, lng: 103.9680, area: 'Pasir Ris' },
  { id: 'al-mawaddah',                 name: 'Al-Mawaddah',                 district: 'East',  lat: 1.3611, lng: 103.9039, area: 'Sengkang' },
  { id: 'al-taqua',                    name: 'Al-Taqua',                    district: 'East',  lat: 1.3250, lng: 103.9170, area: 'Bedok' },
  { id: 'alkaff-kampung-melayu',       name: 'Alkaff Kampung Melayu',       district: 'East',  lat: 1.3290, lng: 103.9035, area: 'Bedok Reservoir' },
  { id: 'darul-aman',                  name: 'Darul Aman',                  district: 'East',  lat: 1.3192, lng: 103.8945, area: 'Eunos' },
  { id: 'darul-ghufran',               name: 'Darul Ghufran',               district: 'East',  lat: 1.3471, lng: 103.9479, area: 'Tampines' },
  { id: 'haji-mohd-salleh-geylang',    name: 'Haji Mohd Salleh (Geylang)', district: 'East',  lat: 1.3159, lng: 103.8812, area: 'Geylang' },
  { id: 'kampung-siglap',              name: 'Kampung Siglap',              district: 'East',  lat: 1.3109, lng: 103.9220, area: 'Siglap' },
  { id: 'kassim',                      name: 'Kassim',                      district: 'East',  lat: 1.3135, lng: 103.8974, area: 'Changi Road' },
  { id: 'khadijah',                    name: 'Khadijah',                    district: 'East',  lat: 1.3268, lng: 103.9025, area: 'Geylang' },
  { id: 'khalid',                      name: 'Khalid',                      district: 'East',  lat: 1.3061, lng: 103.8775, area: 'Joo Chiat' },
  { id: 'mydin',                       name: 'Mydin',                       district: 'East',  lat: 1.3380, lng: 103.9100, area: 'Kembangan' },
  { id: 'sallim-mattar',               name: 'Sallim Mattar',               district: 'East',  lat: 1.3302, lng: 103.8718, area: 'MacPherson' },
  { id: 'wak-tanjong',                 name: 'Wak Tanjong',                 district: 'East',  lat: 1.3200, lng: 103.8923, area: 'Paya Lebar' },

  // ── South (21) ──────────────────────────────────────────────────────────────
  { id: 'abdul-gafoor',                name: 'Abdul Gafoor',                district: 'South', lat: 1.3062, lng: 103.8512, area: 'Little India' },
  { id: 'al-abrar',                    name: 'Al-Abrar',                    district: 'South', lat: 1.2819, lng: 103.8481, area: 'Telok Ayer' },
  { id: 'al-amin',                     name: 'Al-Amin',                     district: 'South', lat: 1.2860, lng: 103.8120, area: 'Telok Blangah' },
  { id: 'al-falah',                    name: 'Al-Falah',                    district: 'South', lat: 1.3261, lng: 103.8420, area: 'Orchard' },
  { id: 'angullia',                    name: 'Angullia',                    district: 'South', lat: 1.3045, lng: 103.8290, area: 'Little India', imara_url: 'https://angullia.imara.sg', redis_prefix: 'angullia' },
  { id: 'baalwie',                     name: "Ba'alwie",                    district: 'South', lat: 1.3062, lng: 103.8440, area: 'Bukit Timah' },
  { id: 'bencoolen',                   name: 'Bencoolen',                   district: 'South', lat: 1.2982, lng: 103.8481, area: 'Bencoolen / Bugis' },
  { id: 'burhani',                     name: 'Burhani',                     district: 'South', lat: 1.2960, lng: 103.8495, area: 'City Hall' },
  { id: 'haji-muhammad-salleh-palmer', name: 'Haji Muhammad Salleh (Palmer)', district: 'South', lat: 1.2731, lng: 103.8188, area: 'Tanjong Pagar' },
  { id: 'hajjah-fatimah',              name: 'Hajjah Fatimah',              district: 'South', lat: 1.3025, lng: 103.8597, area: 'Kampong Glam' },
  { id: 'jamae-chulia',                name: 'Jamae Chulia',                district: 'South', lat: 1.2851, lng: 103.8481, area: 'Chinatown' },
  { id: 'jamek-queenstown',            name: 'Jamek Queenstown',            district: 'South', lat: 1.2965, lng: 103.8072, area: 'Queenstown' },
  { id: 'jamiyah-ar-rabitah',          name: 'Jamiyah Ar-Rabitah',          district: 'South', lat: 1.2960, lng: 103.8188, area: 'Tiong Bahru' },
  { id: 'kampong-delta',               name: 'Kampong Delta',               district: 'South', lat: 1.2830, lng: 103.8260, area: 'River Valley' },
  { id: 'malabar',                     name: 'Malabar',                     district: 'South', lat: 1.3030, lng: 103.8560, area: 'Victoria Street' },
  { id: 'moulana-mohd-ali',            name: 'Moulana Mohd Ali',            district: 'South', lat: 1.2860, lng: 103.8481, area: 'Raffles Place' },
  { id: 'mujahidin',                   name: 'Mujahidin',                   district: 'South', lat: 1.3060, lng: 103.7960, area: 'Queenstown' },
  { id: 'omar-kampong-melaka',         name: 'Omar Kampong Melaka',         district: 'South', lat: 1.2851, lng: 103.8481, area: 'Clarke Quay' },
  { id: 'sultan',                      name: 'Sultan',                      district: 'South', lat: 1.3043, lng: 103.8599, area: 'Kampong Glam' },
  { id: 'tasek-utara',                 name: 'Tasek Utara',                 district: 'South', lat: 1.3121, lng: 103.8584, area: 'Farrer Park' },
  { id: 'temenggong-daeng-ibrahim',    name: 'Temenggong Daeng Ibrahim',    district: 'South', lat: 1.2621, lng: 103.8101, area: 'Telok Blangah' },

  // ── West (16 MUIS + 1 platform demo = 17) ───────────────────────────────────
  { id: 'ahmad-west',                  name: 'Ahmad',                       district: 'West',  lat: 1.2731, lng: 103.8080, area: 'Pasir Panjang' },
  { id: 'al-firdaus',                  name: 'Al-Firdaus',                  district: 'West',  lat: 1.3870, lng: 103.7420, area: 'Choa Chu Kang' },
  { id: 'al-huda',                     name: 'Al-Huda',                     district: 'West',  lat: 1.3331, lng: 103.7850, area: 'Bukit Timah' },
  { id: 'al-iman',                     name: 'Al-Iman',                     district: 'West',  lat: 1.3730, lng: 103.7640, area: 'Bukit Panjang' },
  { id: 'al-khair',                    name: 'Al-Khair',                    district: 'West',  lat: 1.3689, lng: 103.7471, area: 'Teck Whye' },
  { id: 'al-mukminin',                 name: 'Al-Mukminin',                 district: 'West',  lat: 1.3429, lng: 103.7124, area: 'Jurong East' },
  { id: 'al-noor',                     name: 'Al-Noor',                     district: 'West',  lat: 1.3419, lng: 103.6980, area: 'Jurong West', imara_url: 'https://mosque-os-ai.vercel.app', redis_prefix: '' },
  { id: 'ar-raudhah',                  name: 'Ar-Raudhah',                  district: 'West',  lat: 1.3581, lng: 103.7421, area: 'Bukit Batok' },
  { id: 'assyakirin',                  name: 'Assyakirin',                  district: 'West',  lat: 1.3362, lng: 103.7069, area: 'Taman Jurong' },
  { id: 'darussalam',                  name: 'Darussalam',                  district: 'West',  lat: 1.3192, lng: 103.7650, area: 'Clementi' },
  { id: 'hang-jebat',                  name: 'Hang Jebat',                  district: 'West',  lat: 1.2990, lng: 103.7900, area: 'Portsdown' },
  { id: 'hasanah',                     name: 'Hasanah',                     district: 'West',  lat: 1.3338, lng: 103.7311, area: 'Teban Gardens' },
  { id: 'hussain-sulaiman',            name: 'Hussain Sulaiman',            district: 'West',  lat: 1.2800, lng: 103.8010, area: 'Pasir Panjang' },
  { id: 'maarof',                      name: 'Maarof',                      district: 'West',  lat: 1.3100, lng: 103.7420, area: 'Jurong West' },
  { id: 'pulau-bukom',                 name: 'Pulau Bukom',                 district: 'West',  lat: 1.2282, lng: 103.7580, area: 'Pulau Bukom' },
  { id: 'pusara-aman',                 name: 'Pusara Aman',                 district: 'West',  lat: 1.4388, lng: 103.7110, area: 'Lim Chu Kang' },
  { id: 'tentera-di-raja',             name: 'Tentera Di Raja',             district: 'West',  lat: 1.3060, lng: 103.7730, area: 'Clementi' },
]

export const DISTRICTS: District[] = ['North', 'East', 'South', 'West']

export const DISTRICT_MOSQUE_COUNTS: Record<District, number> = {
  North: 16, East: 18, South: 21, West: 17,
}

/** Approximate SVG polygon paths for Singapore's 4 MUIS mosque districts (viewBox 0 0 400 350) */
export const DISTRICT_PATHS: Record<District, string> = {
  North: 'M55,15 L345,15 L335,120 L200,140 L65,120 Z',
  East:  'M345,15 L395,60 L385,165 L350,235 L290,275 L235,215 L200,140 L335,120 Z',
  South: 'M65,120 L200,140 L235,215 L290,275 L200,330 L110,320 L60,250 L60,175 Z',
  West:  'M55,15 L65,120 L60,175 L60,250 L35,215 L35,100 Z',
}
