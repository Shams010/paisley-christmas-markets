import { isPaisley } from '@/lib/site'

export const PLAN_W = 713
export const PLAN_H = 600

export const PLAN = [
  { n: 1, code: 'A1', box: [152, 505, 187, 535] },
  { n: 2, code: 'A2', box: [147, 462, 183, 492] },
  { n: 3, code: 'A3', box: [142, 420, 178, 450] },
  { n: 4, code: 'A4', box: [136, 381, 171, 411] },
  { n: 5, code: 'A5', box: [132, 340, 167, 370] },
  { n: 6, code: 'A6', box: [126, 301, 161, 331] },
  { n: 7, code: 'A7', box: [119, 261, 155, 291] },
  { n: 8, code: 'A8', box: [113, 220, 148, 250] },
  { n: 9, code: 'A9', box: [107, 178, 142, 208] },
  { n: 10, code: 'A10', box: [307, 188, 345, 222] },
  { n: 11, code: 'B1', box: [295, 148, 333, 181] },
  { n: 12, code: 'B2', box: [404, 317, 437, 343] },
  { n: 13, code: 'B3', box: [410, 356, 438, 390] },
  { n: 14, code: 'B4', box: [405, 400, 439, 428] },
  { n: 15, code: 'B5', box: [405, 440, 438, 467] },
  { n: 16, code: 'B6', box: [406, 480, 440, 508] },
  { n: 17, code: 'C1', box: [426, 230, 466, 270], round: true },
  { n: 18, code: 'C2', box: [399, 58, 438, 97], round: true },
  { n: 19, code: 'C3', box: [365, 84, 406, 125], round: true },
  { n: 20, code: 'C4', box: [446, 184, 485, 224], round: true },
  { n: 21, code: 'C5', box: [457, 139, 498, 181], round: true },
  { n: 22, code: 'D1', box: [445, 77, 481, 130] },
  { n: 23, code: 'D2', box: [208, 528, 260, 557] },
  { n: 24, code: 'D3', box: [275, 517, 326, 544] },
  { n: 25, code: 'D4', box: [338, 511, 388, 536] },
]

const byCode = Object.fromEntries(PLAN.map((p) => [p.code, p]))

export const onPlan = (code) => !isPaisley.value || code in byCode

export const stallNumber = (code) => (isPaisley.value ? (byCode[code]?.n ?? code) : code)

export function boxStyle(code) {
  const [x0, y0, x1, y1] = byCode[code].box
  const pad = 3
  return {
    left: ((x0 - pad) / PLAN_W) * 100 + '%',
    top: ((y0 - pad) / PLAN_H) * 100 + '%',
    width: ((x1 - x0 + pad * 2) / PLAN_W) * 100 + '%',
    height: ((y1 - y0 + pad * 2) / PLAN_H) * 100 + '%',
  }
}

export const isRound = (code) => byCode[code]?.round === true

export const byStall = (a, b) => String(stallNumber(a.code)).localeCompare(String(stallNumber(b.code)), undefined, { numeric: true })

export function planStalls(stalls) {
  return (stalls ?? []).filter((s) => onPlan(s.code)).sort(byStall)
}
