import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { formatMoney, formatDate, BL_STATUS_LABEL, BL_STATUS_COLOR } from '@/lib/utils/format'

export default async function BillingPage() {
  const sb = await createClient()
  const { data: billings } = await sb
    .from('billings')
    .select('*, customers(name), billing_installments(*)')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">ใบวางบิล</h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{(billings ?? []).length} ใบ</p>
        </div>
      </div>

      {(billings ?? []).length === 0 ? (
        <div className="glass p-16 text-center">
          <div className="text-4xl mb-3 opacity-30">💰</div>
          <div className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>ยังไม่มีใบวางบิล</div>
          <div className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>สร้างจากใบเสนอราคาที่อนุมัติแล้ว</div>
        </div>
      ) : (
        <div className="space-y-4">
          {(billings ?? []).map((b: any) => {
            const insts: any[] = b.billing_installments ?? []
            const paidCount = insts.filter(i => i.status === 'paid').length
            return (
              <div key={b.id} className="glass overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm" style={{ color: '#818cf8' }}>{b.doc_no}</span>
                      <Badge label={BL_STATUS_LABEL[b.status] ?? b.status} colorClass={BL_STATUS_COLOR[b.status] ?? ''} />
                    </div>
                    <div className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>{b.customers?.name ?? '—'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{formatMoney(b.grand_total)} ฿</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{paidCount}/{insts.length} งวดชำระแล้ว</div>
                  </div>
                </div>
                {insts.map((inst: any) => (
                  <div key={inst.id} className="flex items-center justify-between px-5 py-3 transition-colors"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                        style={inst.status === 'paid'
                          ? { background: 'rgba(52,211,153,0.2)', color: '#6ee7b7' }
                          : { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.3)' }}>
                        {inst.installment_no}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{inst.label}</div>
                        <div className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                          {inst.percent ? `${inst.percent}%` : 'คงเหลือ / fixed'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-sm font-medium">{formatMoney(inst.amount)} ฿</div>
                      {inst.status === 'paid'
                        ? <Badge label="ชำระแล้ว" colorClass="bg-emerald-500/15 text-emerald-300 border-emerald-500/25" />
                        : (
                          <form action={`/api/billing/${b.id}/pay`} method="POST">
                            <input type="hidden" name="installment_id" value={inst.id} />
                            <button type="submit" className="text-xs px-3 py-1.5 rounded-lg transition-colors"
                              style={{ background: 'rgba(79,70,229,0.8)', color: 'white' }}>
                              รับชำระ
                            </button>
                          </form>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
