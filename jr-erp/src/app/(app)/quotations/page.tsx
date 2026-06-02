import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatMoney, formatDate, QT_STATUS_LABEL, QT_STATUS_COLOR } from '@/lib/utils/format'

export default async function QuotationsPage() {
  const sb = await createClient()
  const { data: quotations } = await sb
    .from('quotations')
    .select('*, customers(name)')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">ใบเสนอราคา</h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{(quotations ?? []).length} ใบ</p>
        </div>
        <Link href="/quotations/new"
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg"
          style={{ background: '#4f46e5', color: 'white' }}>
          <Plus size={14} /> สร้างใบเสนอราคา
        </Link>
      </div>

      <div className="glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              {['เลขที่', 'ลูกค้า / งาน', 'วันที่', 'ยอดรวม', 'Rev', 'สถานะ', ''].map(h => (
                <th key={h} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgba(255,255,255,0.3)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(quotations ?? []).length === 0 && (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-sm" style={{ color: 'rgba(255,255,255,0.25)' }}>ยังไม่มีใบเสนอราคา</td></tr>
            )}
            {(quotations ?? []).map((q: any) => (
              <tr key={q.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
                className="transition-colors"
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <td className="px-5 py-3">
                  <div className="text-xs font-mono" style={{ color: '#818cf8' }}>{q.doc_no}</div>
                </td>
                <td className="px-5 py-3">
                  <div className="text-sm font-medium">{q.customers?.name ?? '—'}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{q.job_name ?? '—'}</div>
                </td>
                <td className="px-5 py-3 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{formatDate(q.issue_date)}</td>
                <td className="px-5 py-3 text-sm font-medium">{formatMoney(q.grand_total)} ฿</td>
                <td className="px-5 py-3">
                  {q.revision > 0
                    ? <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(251,146,60,0.15)', color: '#fb923c', border: '1px solid rgba(251,146,60,0.2)' }}>Rev0{q.revision}</span>
                    : <span style={{ color: 'rgba(255,255,255,0.15)' }}>—</span>}
                </td>
                <td className="px-5 py-3">
                  <Badge label={QT_STATUS_LABEL[q.status] ?? q.status} colorClass={QT_STATUS_COLOR[q.status] ?? ''} />
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/quotations/${q.id}`} className="text-xs transition-colors" style={{ color: '#818cf8' }}>ดู</Link>
                    {q.status === 'approved' && (
                      <Link href={`/billing/new?from=${q.id}`} className="text-xs transition-colors" style={{ color: 'rgba(255,255,255,0.3)' }}>วางบิล →</Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
