import type { District } from './mosques-sg'

export type MuisPath = { district: District; d: string }

// MUIS administrative district boundary polygons
// SVG viewBox 0 0 800 497 — geoViewBox 103.619,1.471–104.085,1.180
// Coordinate conversion: x=(lon-103.619)/0.466*800, y=(1.471-lat)/0.291*497
// These are applied with clipPath="url(#sg-island)" to clip to actual island outline.
//
// Key boundary anchors verified against mosque lat/lng data:
//   North-East dividing line: (440,0)→(435,95)→(428,150)→(422,195)→(420,228)
//     AMK [388,174] stays North ✓  Hougang [458,171] goes East ✓
//     Punggol [493,120] goes East ✓  Bishan [393,205] stays North ✓
//   East-South dividing line: (420,228)→(490,290)→(520,390)→(550,497)
//     Geylang [451,265] stays South ✓  Bedok [524,251] goes East ✓
//   South-West dividing line: (310,238)→(250,268)→(205,300)→(195,370)→(220,440)→(265,497)
//     Queenstown [321,294] stays South ✓  Clementi [251,266] goes West ✓

export const MUIS_PATHS: MuisPath[] = [
  {
    district: 'North',
    // Woodlands, Sembawang, Yishun, AMK, Bishan — upper-left
    d: 'M 0 0 L 440 0 L 435 95 L 428 150 L 422 195 L 420 228 L 310 238 L 200 230 L 90 210 L 0 195 Z',
  },
  {
    district: 'East',
    // Punggol, Sengkang, Hougang, Tampines, Pasir Ris, Bedok, Changi — right side
    d: 'M 440 0 L 800 0 L 800 497 L 550 497 L 520 390 L 490 290 L 420 228 L 422 195 L 428 150 L 435 95 L 440 0 Z',
  },
  {
    district: 'South',
    // CBD, Orchard, Queenstown, Geylang, Kampong Glam — central lower
    d: 'M 420 228 L 490 290 L 520 390 L 550 497 L 265 497 L 220 440 L 195 370 L 205 300 L 250 268 L 310 238 L 420 228 Z',
  },
  {
    district: 'West',
    // Jurong, Clementi, Bukit Panjang, Choa Chu Kang — left lower
    d: 'M 0 195 L 90 210 L 200 230 L 310 238 L 250 268 L 205 300 L 195 370 L 220 440 L 265 497 L 0 497 Z',
  },
]
