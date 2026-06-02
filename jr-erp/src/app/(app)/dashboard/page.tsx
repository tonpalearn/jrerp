import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { formatMoney, formatDate, JOB_STATUS_LABEL, JOB_STATUS_COLOR } from '@/lib/utils/format'
import { Plus } from 'lucide-react'

export default async function DashboardPage() {
  const sb = await createClient()

  const [{ data: jobs }, { data: quotations }, { count: custCount }] = await Promise.all([
    sb.from('jobs').select('*, quotations(doc_no,job_name), customers(name)').order('created_at', { ascending: false }).limit(10),
    sb.from('quotations').select('id').eq('status', 'approved'),
    sb.from('customers').select('id', { count: 'exact', head: true }),
  ])

  const jobsByStatus = (s: string) => (jobs ?? []).filter((j: any) => j.status === s).length

  const stats = [
    { label: 'งานทั้งหมด',  value: (jobs ?? []).length, color: 'from-indigo-500/20 to-indigo-700/5 border-indigo-500/20', icon: '📋' },
    { label: 'กำลังผลิต',  value: jobsByStatus('producing'), color: 'from-blue-500/20 to-blue-700/5 border-blue-500/20', icon: '🏭' },
    { label: 'QC / ติดตั้ง', value: jobsByStatus('qc') + jobsByStatus('installing'), color: 'from-violet-500/20 to-violet-700/5 border-violet-500/20', icon: '🔧' },
    { label: 'เสร็จแล้ว',  value: jobsByStatus('done'), color: 'from-emerald-500/20 to-emerald-700/5 border-emerald-500/20', icon: '✅' },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Dashboard</h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>
            ภาพรวม · {new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Link href="/quotations/new"
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors"
          style={{ background: '#4f46e5', color: 'white' }}>
          <Plus size={14} /> ใบเสนอราคาใหม่
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {stats.map(s => (
          <div key={s.label} className={`glass p-4 bg-gradient-to-br ${s.color} border`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>{s.label}</div>
              </div>
              <div className="text-2xl opacity-60">{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Jobs Table */}
      <div className="glass overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="text-sm font-semibold">งานล่าสุด</div>
          <Link href="/jobs" className="text-xs" style={{ color: '#818cf8' }}>ดูทั้งหมด →</Link>
        </div>
        <table className="w-full">
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
              {['งาน / ชื่อ', 'ลูกค้า', 'มูลค่า (฿)', 'สถานะ', 'ติดตั้ง'].map(h => (
                <th key={h} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgba(255,255,255,0.3)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(jobs ?? []).length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-sm" style={{ color: 'rgba(255,255,255,0.25)' }}>ยังไม่มีงาน</td></tr>
            )}
            {(jobs ?? []).map((j: any) => (
              <tr key={j.id} className="transition-colors" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <td className="px-5 py-3">
                  <div className="text-xs font-mono" style={{ color: '#818cf8' }}>{j.quotations?.doc_no}</div>
                  <div className="text-sm font-medium">{j.quotations?.job_name ?? '—'}</div>
                </td>
                <td className="px-5 py-3 text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>{j.customers?.name ?? '—'}</td>
                <td className="px-5 py-3 text-sm font-medium text-right">—</td>
                <td className="px-5 py-3">
                  <Badge label={JOB_STATUS_LABEL[j.status] ?? j.status} colorClass={JOB_STATUS_COLOR[j.status] ?? ''} />
                </td>
                <td className="px-5 py-3 text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  {formatDate(j.scheduled_install_date)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
