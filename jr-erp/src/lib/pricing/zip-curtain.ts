export const FABRIC_RATES: Record<string, Record<string, number>> = {
  Z100:  { '0%':1220,'1-2%':1160,'3%':1220,'5%':1090,'10%':1090,'30%':1090,'PET':1290 },
  Z120:  { '0%':1330,'1-2%':1270,'3%':1330,'5%':1200,'10%':1200,'30%':1200,'PET':1400 },
  Z145D: { '0%':2390,'1-2%':2390,'3%':2390,'5%':2390,'10%':2390,'30%':2390,'PET':2390 },
  Z120W: { '0%':2340,'1-2%':2280,'3%':2340,'5%':2210,'10%':2210,'30%':2210 },
}

export const CTRL_COST: Record<string, number> = {
  manual: 810, aok220: 2340, dooya: 2210, aok50n: 2730,
}

export const CTRL_LABELS: Record<string, string> = {
  manual: 'มือดึง', aok220: 'AOK 220V', dooya: 'DOOYA', aok50n: 'AOK 50N',
}

export const MIN_AREA: Record<string, number> = {
  Z100: 3, Z120: 3, Z145D: 3, Z120W: 6,
}

export const MARKUP: Record<string, number> = { retail: 2.0, project: 1.75 }

export const FABRIC_OPTIONS = (model: string) =>
  model === 'Z120W'
    ? ['0%','1-2%','3%','5%','10%','30%']
    : ['0%','1-2%','3%','5%','10%','30%','PET']

export interface LineInput {
  product_model: string
  width_m: number
  height_m: number
  fabric_type: string
  control_system: string
}

export interface LineResult {
  area_sqm: number
  landed_cost: number
  unit_price: number   // goods_price / area
  line_total: number   // goods_price
}

export function calcLine(line: LineInput, customerType: 'retail' | 'project'): LineResult {
  const area = Math.max(line.width_m * line.height_m, MIN_AREA[line.product_model] ?? 1)
  const fabricRate = FABRIC_RATES[line.product_model]?.[line.fabric_type] ?? 0
  const ctrlCost = CTRL_COST[line.control_system] ?? 0
  const ctrlMult = line.product_model === 'Z145D' ? 2 : 1
  const landedCost = area * fabricRate + ctrlCost * ctrlMult
  const goodsPrice = Math.round(landedCost * (MARKUP[customerType] ?? 2))
  return {
    area_sqm: Math.round(area * 100) / 100,
    landed_cost: Math.round(landedCost * 100) / 100,
    unit_price: area > 0 ? Math.round(goodsPrice / area * 100) / 100 : 0,
    line_total: goodsPrice,
  }
}

export interface SummaryInput {
  lines: Array<LineInput & { line_total: number; area_sqm: number; landed_cost: number }>
  customerType: 'retail' | 'project'
  vatOption: 'include_vat' | 'exclude_vat' | 'withholding_tax'
  installByCustomer: boolean
  scaffoldSurcharge: number
}

export interface SummaryResult {
  totalGoods: number
  totalArea: number
  discountRate: number
  discountAmount: number
  installFee: number
  subtotal: number       // rounded to 100
  vat: number
  grandTotal: number
  landedTotal: number
  profit: number
  profitPct: number
}

export function calcSummary(input: SummaryInput): SummaryResult {
  const { lines, customerType, vatOption, installByCustomer, scaffoldSurcharge } = input
  const totalGoods = lines.reduce((s, l) => s + l.line_total, 0)
  const totalArea  = lines.reduce((s, l) => s + l.area_sqm, 0)

  let discountRate = 0
  if (customerType === 'retail') {
    if (totalArea > 30) discountRate = 0.05
    else if (totalArea >= 15) discountRate = 0.03
  } else {
    if (totalArea > 1000) discountRate = 0.15
    else if (totalArea > 500) discountRate = 0.12
    else if (totalArea >= 200) discountRate = 0.08
  }
  const discountAmount = Math.round(totalGoods * discountRate)
  const installFee = installByCustomer ? 0 : Math.round(5000 + 600 * totalArea)
  const raw = totalGoods - discountAmount + installFee + (scaffoldSurcharge ?? 0)
  const subtotal = Math.round(raw / 100) * 100
  const vat = vatOption === 'include_vat' ? Math.round(subtotal * 0.07) : 0
  const grandTotal = subtotal + vat
  const landedTotal = lines.reduce((s, l) => s + l.landed_cost, 0)
  const profit = grandTotal - landedTotal - installFee
  const profitPct = grandTotal > 0 ? Math.round(profit / grandTotal * 1000) / 10 : 0

  return { totalGoods, totalArea: Math.round(totalArea * 10) / 10, discountRate, discountAmount, installFee, subtotal, vat, grandTotal, landedTotal, profit, profitPct }
}

export function suggestModel(widthM: number, heightM: number): string {
  if (widthM > 5) return 'Z120W'
  if (heightM > 3) return 'Z120'
  return 'Z100'
}

export function validateLine(model: string, fabric: string): string | null {
  if (model === 'Z120W' && fabric === 'PET') return 'รุ่น Z120W ไม่รองรับผ้า PET'
  return null
}
