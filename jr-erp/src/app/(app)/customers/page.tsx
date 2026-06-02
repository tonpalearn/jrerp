import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus, Building2, Home } from 'lucide-react'

export default async function CustomersPage() {
  const sb = await createClient()
  const { data: customers } = await sb.from('customers').select('*').order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">ลูกค้า</h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{(customers ?? []).length} รายการ</p>
        </div>
        <Link href="/customers/new"
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg"
          style={{ background: '#4f46e5', color: 'white' }}>
          <Plus size={14} /> เพิ่มลูกค้า
        </Link>
      </div>

      {(customers ?? []).length === 0 ? (
        <div className="glass p-16 text-center">
          <div className="text-4xl mb-3 opacity-30">👥</div>
          <div className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>ยังไม่มีลูกค้า</div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {(customers ?? []).map((c: any) => (
            <div key={c.id} className="glass p-5 transition-all cursor-pointer"
              style={{ borderRadius: 12 }}>
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: c.customer_type === 'project' ? 'rgba(139,92,246,0.2)' : 'rgba(59,130,246,0.2)' }}>
                  {c.customer_type === 'project' ? <Building2 size={18} style={{ color: '#c4b5fd' }} /> : <Home size={18} style={{ color: '#93c5fd' }} />}
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full"
                  style={c.customer_type === 'project'
                    ? { background: 'rgba(139,92,246,0.15)', color: '#c4b5fd', border: '1px solid rgba(139,92,246,0.2)' }
                    : { background: 'rgba(59,130,246,0.15)', color: '#93c5fd', border: '1px solid rgba(59,130,246,0.2)' }}>
                  {c.customer_type === 'project' ? 'โครงการ ×1.75' : 'ปลีก ×2.0'}
                </span>
              </div>
              <div className="font-medium text-sm">{c.name}</div>
              {c.phone && <div className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>{c.phone}</div>}
              {c.address && <div className="text-xs mt-1 truncate" style={{ color: 'rgba(255,255,255,0.25)' }}>{c.address}</div>}
              <div className="flex items-center gap-3 mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span className="text-xs" style={{ color: '#818cf8', cursor: 'pointer' }}>ดูประวัติ</span>
                <Link href={`/quotations/new?customer=${c.id}`} className="text-xs ml-auto transition-colors"
                  style={{ color: 'rgba(255,255,255,0.3)' }}>
                  + สร้าง QT →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
