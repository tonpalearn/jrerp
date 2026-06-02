import { createClient } from '@/lib/supabase/server'
import { JOB_STATUS_LABEL, JOB_STATUS_COLOR, formatMoney, formatDate } from '@/lib/utils/format'

const COLUMNS = [
  { key: 'waiting',    label: 'รอผลิต',      color: '#9ca3af' },
  { key: 'producing',  label: 'กำลังผลิต',   color: '#a5b4fc' },
  { key: 'qc',         label: 'QC',           color: '#fbbf24' },
  { key: 'installing', label: 'ติดตั้ง',      color: '#c4b5fd' },
  { key: 'done',       label: 'เสร็จ',        color: '#6ee7b7' },
]

export default async function JobsPage() {
  const sb = await createClient()
  const { data: jobs } = await sb
    .from('jobs')
    .select('*, quotations(doc_no,job_name,grand_total), customers(name)')
    .order('created_at', { ascending: false })

  const byStatus = (s: string) => (jobs ?? []).filter((j: any) => j.status === s)

  return (
    <div>
      <h1 className="text-xl font-bold mb-6">คิวงาน / Job Board</h1>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {COLUMNS.map(col => {
          const colJobs = byStatus(col.key)
          return (
            <div key={col.key} className="flex-shrink-0 w-52">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold" style={{ color: col.color }}>{col.label}</span>
                <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.35)' }}>{colJobs.length}</span>
              </div>
              <div className="space-y-3">
                {colJobs.length === 0 && (
                  <div className="text-xs text-center py-8 rounded-xl" style={{ color: 'rgba(255,255,255,0.15)', border: '1px dashed rgba(255,255,255,0.08)' }}>ไม่มีงาน</div>
                )}
                {colJobs.map((j: any) => (
                  <div key={j.id} className="glass p-3.5 cursor-pointer transition-all"
                    style={{ borderRadius: 12 }}>
                    <div className="text-xs font-mono mb-1" style={{ color: '#818cf8' }}>{j.quotations?.doc_no}</div>
                    <div className="text-sm font-medium leading-snug">{j.customers?.name ?? '—'}</div>
                    {j.quotations?.job_name && <div className="text-xs mt-0.5 truncate" style={{ color: 'rgba(255,255,255,0.35)' }}>{j.quotations.job_name}</div>}
                    <div className="flex items-center justify-between mt-3 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <span className="text-xs font-medium">{formatMoney(j.quotations?.grand_total)} ฿</span>
                      <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>{formatDate(j.scheduled_install_date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
