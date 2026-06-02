import { createClient } from '@/lib/supabase/server'
import { formatMoney, formatDate } from '@/lib/utils/format'

export default async function ReceiptsPage() {
  const sb = await createClient()
  const { data: receipts } = await sb
    .from('receipts')
    .select('*, customers(name)')
    .order('issued_at', { ascending: false })

  const METHOD_LABEL: Record<string, string> = { transfer: 'โอน', cash: 'เงินสด', cheque: 'เช็ค' }

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">ใบเสร็จรับเงิน</h1>
      <div className="glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              {['เลขที่', 'ลูกค้า', 'จำนวนเงิน', 'วิธีชำระ', 'วันที่'].map(h => (
                <th key={h} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgba(255,255,255,0.3)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(receipts ?? []).length === 0 && (
              <tr><td colSpan={5} className="px-5 py-12 text-center text-sm" style={{ color: 'rgba(255,255,255,0.25)' }}>ยังไม่มีใบเสร็จ</td></tr>
            )}
            {(receipts ?? []).map((r: any) => (
              <tr key={r.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <td className="px-5 py-3 text-xs font-mono" style={{ color: '#818cf8' }}>{r.doc_no}</td>
                <td className="px-5 py-3 text-sm">{r.customers?.name ?? '—'}</td>
                <td className="px-5 py-3 text-sm font-medium">{formatMoney(r.amount)} ฿</td>
                <td className="px-5 py-3 text-sm" style={{ color: 'rgba(255,255,255,0.55)' }}>{METHOD_LABEL[r.payment_method] ?? r.payment_method ?? '—'}</td>
                <td className="px-5 py-3 text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{formatDate(r.issued_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
