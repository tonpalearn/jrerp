export interface Installment {
  installment_no: number
  label: string
  percent: number | null
  amount: number
}

export function calcInstallments(grandTotal: number): Installment[] {
  const amt = Math.round(grandTotal)

  if (amt <= 100_000) {
    return [
      { installment_no: 1, label: 'มัดจำ', percent: 70, amount: Math.round(amt * 0.7) },
      { installment_no: 2, label: 'งวดสุดท้าย', percent: 30, amount: Math.round(amt * 0.3) },
    ]
  }

  if (amt <= 300_000) {
    return [
      { installment_no: 1, label: 'มัดจำ', percent: 40, amount: Math.round(amt * 0.4) },
      { installment_no: 2, label: 'งวด 2', percent: 50, amount: Math.round(amt * 0.5) },
      { installment_no: 3, label: 'งวดสุดท้าย', percent: 10, amount: Math.round(amt * 0.1) },
    ]
  }

  if (amt <= 700_000) {
    const a1 = Math.round(amt * 0.35)
    const a2 = Math.round(amt * 0.30)
    const a4 = 40_000
    return [
      { installment_no: 1, label: 'มัดจำ', percent: 35, amount: a1 },
      { installment_no: 2, label: 'งวด 2', percent: 30, amount: a2 },
      { installment_no: 3, label: 'งวด 3', percent: null, amount: amt - a1 - a2 - a4 },
      { installment_no: 4, label: 'งวดสุดท้าย', percent: null, amount: a4 },
    ]
  }

  const a1 = Math.round(amt * 0.25)
  const a2 = Math.round(amt * 0.25)
  const a3 = Math.round(amt * 0.25)
  const a5 = 40_000
  return [
    { installment_no: 1, label: 'มัดจำ', percent: 25, amount: a1 },
    { installment_no: 2, label: 'งวด 2', percent: 25, amount: a2 },
    { installment_no: 3, label: 'งวด 3', percent: 25, amount: a3 },
    { installment_no: 4, label: 'งวด 4', percent: null, amount: amt - a1 - a2 - a3 - a5 },
    { installment_no: 5, label: 'งวดสุดท้าย', percent: null, amount: a5 },
  ]
}
