export function formatMoney(n: number | null | undefined): string {
  if (n == null) return '—'
  return Number(n).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

export const JOB_STATUS_LABEL: Record<string, string> = {
  waiting: 'รอผลิต', producing: 'กำลังผลิต', qc: 'QC',
  installing: 'ติดตั้ง', done: 'เสร็จ',
}

export const JOB_STATUS_COLOR: Record<string, string> = {
  waiting:    'bg-gray-500/15 text-gray-400 border-gray-500/20',
  producing:  'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
  qc:         'bg-yellow-500/15 text-yellow-300 border-yellow-500/25',
  installing: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
  done:       'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
}

export const QT_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', sent: 'ส่งแล้ว', approved: 'อนุมัติ', cancelled: 'ยกเลิก',
}

export const QT_STATUS_COLOR: Record<string, string> = {
  draft:     'bg-gray-500/15 text-gray-400 border-gray-500/20',
  sent:      'bg-blue-500/15 text-blue-300 border-blue-500/25',
  approved:  'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  cancelled: 'bg-red-500/15 text-red-400 border-red-500/20',
}

export const BL_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', sent: 'ส่งแล้ว', partially_paid: 'ชำระบางส่วน', paid: 'ชำระครบ',
}

export const BL_STATUS_COLOR: Record<string, string> = {
  draft:          'bg-gray-500/15 text-gray-400 border-gray-500/20',
  sent:           'bg-blue-500/15 text-blue-300 border-blue-500/25',
  partially_paid: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25',
  paid:           'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
}
