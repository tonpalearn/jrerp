'use client'
import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Trash2, ArrowLeft, Save, Eye } from 'lucide-react'
import {
  FABRIC_RATES, CTRL_COST, CTRL_LABELS, MIN_AREA, FABRIC_OPTIONS,
  calcLine, calcSummary, suggestModel, validateLine,
} from '@/lib/pricing/zip-curtain'
import { calcInstallments } from '@/lib/billing/installments'
import { formatMoney } from '@/lib/utils/format'

interface Customer { id: string; name: string; customer_type: string; address: string | null; phone: string | null }
interface LineItem { _id: string; position_name: string; product_model: string; width_m: number; height_m: number; fabric_type: string; control_system: string }

const MODELS = ['Z100', 'Z120', 'Z145D', 'Z120W']

export default function QuotationForm({
  customers,
  defaultCustomerId,
  userRole,
}: {
  customers: Customer[]
  defaultCustomerId?: string
  userRole: string
}) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [ownerMode, setOwnerMode] = useState(userRole === 'owner')
  const [showInstModal, setShowInstModal] = useState(false)
  const [custId, setCustId] = useState(defaultCustomerId ?? customers[0]?.id ?? '')
  const [jobName, setJobName] = useState('')
  const [custType, setCustType] = useState<'retail'|'project'>(customers.find(c => c.id === (defaultCustomerId ?? customers[0]?.id))?.customer_type as any ?? 'retail')
  const [vatOpt, setVatOpt] = useState<'include_vat'|'exclude_vat'|'withholding_tax'>('include_vat')
  const [installByCust, setInstallByCust] = useState(false)
  const [scaffold, setScaffold] = useState(0)
  const [lines, setLines] = useState<LineItem[]>([
    { _id: '1', position_name: '', product_model: 'Z100', width_m: 3, height_m: 2.5, fabric_type: '5%', control_system: 'manual' },
  ])

  const selCust = customers.find(c => c.id === custId)

  function handleCustChange(id: string) {
    setCustId(id)
    const c = customers.find(x => x.id === id)
    if (c) setCustType(c.customer_type as any)
  }

  function addLine() {
    setLines(l => [...l, { _id: Date.now().toString(), position_name: '', product_model: 'Z100', width_m: 3, height_m: 2.5, fabric_type: '5%', control_system: 'manual' }])
  }

  function removeLine(id: string) {
    if (lines.length > 1) setLines(l => l.filter(x => x._id !== id))
  }

  function updateLine(id: string, field: keyof LineItem, value: string | number) {
    setLines(l => l.map(x => {
      if (x._id !== id) return x
      const updated = { ...x, [field]: value }
      if (field === 'product_model' && value === 'Z120W' && updated.fabric_type === 'PET') updated.fabric_type = '5%'
      return updated
    }))
  }

  const calcedLines = lines.map(l => ({ ...l, ...calcLine(l, custType) }))
  const summary = calcSummary({ lines: calcedLines, customerType: custType, vatOption: vatOpt, installByCustomer: installByCust, scaffoldSurcharge: scaffold })
  const installments = calcInstallments(summary.grandTotal)

  async function handleSave(status: 'draft' | 'approved') {
    if (!custId) return
    setSaving(true)
    const body = { customer_id: custId, job_name: jobName, customer_type: custType, vat_option: vatOpt, install_by_customer: installByCust, scaffold_surcharge: scaffold, grand_total: summary.grandTotal, status, lines: calcedLines }
    const res = await fetch('/api/quotations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (res.ok) {
      const { id } = await res.json()
      router.push(`/quotations/${id}`)
    } else {
      alert('เกิดข้อผิดพลาด')
      setSaving(false)
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <Link href="/quotations" className="flex items-center gap-1 text-sm transition-colors" style={{ color: 'rgba(255,255,255,0.35)' }}>
          <ArrowLeft size={14} /> กลับ
        </Link>
        <div>
          <h1 className="text-xl font-bold">ใบเสนอราคาใหม่</h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>Draft</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {userRole === 'owner' && (
            <label className="flex items-center gap-2 cursor-pointer" onClick={() => setOwnerMode(v => !v)}>
              <div className="w-9 h-5 rounded-full relative transition-all" style={{ background: ownerMode ? '#d97706' : 'rgba(255,255,255,0.15)' }}>
                <div className="w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 transition-all" style={{ left: ownerMode ? 19 : 2 }} />
              </div>
              <span className="text-xs" style={{ color: ownerMode ? '#fbbf24' : 'rgba(255,255,255,0.3)' }}>Owner Mode</span>
            </label>
          )}
          <button onClick={() => handleSave('draft')} disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-all"
            style={{ borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.6)' }}>
            <Save size={12} /> Draft
          </button>
          <button onClick={() => handleSave('approved')} disabled={saving}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs rounded-lg transition-all"
            style={{ background: '#4f46e5', color: 'white' }}>
            <Eye size={12} /> อนุมัติ
          </button>
        </div>
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: '1fr 280px' }}>
        <div className="space-y-4">
          {/* Customer panel */}
          <div className="glass p-5">
            <div className="text-xs mb-3 uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.25)' }}>ข้อมูลลูกค้า</div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs block mb-1" style={{ color: 'rgba(255,255,255,0.35)' }}>ลูกค้า</label>
                <select value={custId} onChange={e => handleCustChange(e.target.value)} className="input-base">
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs block mb-1" style={{ color: 'rgba(255,255,255,0.35)' }}>ชื่องาน</label>
                <input value={jobName} onChange={e => setJobName(e.target.value)} className="input-base" placeholder="ชื่อโปรเจกต์/งาน" />
              </div>
              <div className="col-span-2">
                <label className="text-xs block mb-1" style={{ color: 'rgba(255,255,255,0.35)' }}>ที่อยู่ (auto-fill)</label>
                <input value={selCust?.address ?? ''} readOnly className="input-base" style={{ color: 'rgba(255,255,255,0.5)' }} />
              </div>
            </div>
            <div className="flex items-center gap-5 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>ประเภท</span>
                <div className="flex rounded-lg p-0.5" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  {(['retail','project'] as const).map(t => (
                    <button key={t} onClick={() => setCustType(t)}
                      className="px-3 py-1.5 text-xs rounded-md transition-all"
                      style={custType === t ? { background: '#4f46e5', color: 'white' } : { color: 'rgba(255,255,255,0.35)' }}>
                      {t === 'retail' ? 'ปลีก ×2.0' : 'โครงการ ×1.75'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>VAT</span>
                <select value={vatOpt} onChange={e => setVatOpt(e.target.value as any)} className="input-base" style={{ width: 160 }}>
                  <option value="include_vat">มี VAT 7%</option>
                  <option value="exclude_vat">ไม่มี VAT</option>
                  <option value="withholding_tax">หัก ณ ที่จ่าย</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer ml-auto" style={{ color: 'rgba(255,255,255,0.35)' }}>
                <input type="checkbox" checked={installByCust} onChange={e => setInstallByCust(e.target.checked)} className="accent-indigo-500" />
                ลูกค้าติดตั้งเอง
              </label>
            </div>
          </div>

          {/* Line items */}
          <div className="glass overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="text-xs uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.25)' }}>รายการสินค้า</div>
              <button onClick={addLine} className="flex items-center gap-1 text-xs transition-colors" style={{ color: '#818cf8' }}>
                <Plus size={12} /> เพิ่มรายการ
              </button>
            </div>
            <div className="grid px-4 py-2 text-xs" style={{ gridTemplateColumns: '2fr 90px 65px 65px 100px 115px 85px 20px', color: 'rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <div>ตำแหน่ง</div><div>รุ่น</div><div className="text-center">กว้าง(ม.)</div><div className="text-center">สูง(ม.)</div><div>ผ้า</div><div>ควบคุม</div><div className="text-right">ราคา</div><div />
            </div>
            {calcedLines.map((l, i) => {
              const err = validateLine(l.product_model, l.fabric_type)
              return (
                <div key={l._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <div className="grid px-4 py-2.5 items-center gap-2" style={{ gridTemplateColumns: '2fr 90px 65px 65px 100px 115px 85px 20px' }}>
                    <input className="input-base text-xs" value={l.position_name} onChange={e => updateLine(l._id, 'position_name', e.target.value)} placeholder="ตำแหน่ง" />
                    <select className="input-base text-xs" value={l.product_model} onChange={e => updateLine(l._id, 'product_model', e.target.value)}>
                      {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <input type="number" className="input-base text-xs text-center" value={l.width_m} step="0.1" min="0" onChange={e => updateLine(l._id, 'width_m', parseFloat(e.target.value) || 0)} />
                    <input type="number" className="input-base text-xs text-center" value={l.height_m} step="0.1" min="0" onChange={e => updateLine(l._id, 'height_m', parseFloat(e.target.value) || 0)} />
                    <select className="input-base text-xs" value={l.fabric_type} onChange={e => updateLine(l._id, 'fabric_type', e.target.value)}>
                      {FABRIC_OPTIONS(l.product_model).map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <select className="input-base text-xs" value={l.control_system} onChange={e => updateLine(l._id, 'control_system', e.target.value)}>
                      {Object.entries(CTRL_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <div className="text-right text-xs font-semibold" style={{ color: '#a5b4fc' }}>{formatMoney(l.line_total)} ฿</div>
                    <button onClick={() => removeLine(l._id)} className="text-xs transition-colors" style={{ color: 'rgba(255,255,255,0.2)' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                      onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.2)')}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="px-4 pb-2 text-xs flex gap-4" style={{ color: 'rgba(255,255,255,0.2)' }}>
                    <span>พื้นที่: {l.area_sqm.toFixed(2)} ตร.ม.</span>
                    {ownerMode && <span style={{ color: 'rgba(217,119,6,0.6)' }}>ต้นทุน: {formatMoney(Math.round(l.landed_cost))} ฿</span>}
                    {err && <span style={{ color: '#f87171' }}>⚠ {err}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Summary */}
        <div>
          <div className="glass p-5 sticky top-4">
            <div className="text-xs uppercase tracking-wider mb-4" style={{ color: 'rgba(255,255,255,0.25)' }}>สรุปราคา</div>
            <div className="space-y-2.5 text-sm">
              <Row label="รวมสินค้า" value={`${formatMoney(summary.totalGoods)} ฿`} />
              {summary.discountAmount > 0
                ? <Row label={`ส่วนลด ${(summary.discountRate * 100).toFixed(0)}% (${summary.totalArea} ตร.ม.)`} value={`−${formatMoney(summary.discountAmount)} ฿`} valueColor="#6ee7b7" />
                : <Row label="ส่วนลด" value="ยังไม่ถึงขั้นต่ำ" muted />}
              {!installByCust
                ? <Row label={`ค่าติดตั้ง (${summary.totalArea} ตร.ม.)`} value={`${formatMoney(summary.installFee)} ฿`} muted />
                : <Row label="ค่าติดตั้ง" value="ลูกค้าดำเนินการเอง" muted strikeLabel />}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 8 }}>
                <Row label="ราคาสุทธิ (×100)" value={`${formatMoney(summary.subtotal)} ฿`} bold />
              </div>
              {vatOpt === 'include_vat' && <Row label="VAT 7%" value={`${formatMoney(summary.vat)} ฿`} muted small />}
              <div className="pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <div className="flex items-end justify-between">
                  <span className="font-semibold">รวมทั้งสิ้น</span>
                  <div className="text-right">
                    <div className="text-2xl font-bold" style={{ color: '#a5b4fc' }}>{formatMoney(summary.grandTotal)}</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>บาท</div>
                  </div>
                </div>
              </div>
            </div>

            {ownerMode && (
              <div className="mt-4 pt-4 p-3 rounded-xl" style={{ border: '1px solid rgba(217,119,6,0.25)', background: 'rgba(217,119,6,0.08)' }}>
                <div className="text-xs uppercase tracking-wide mb-2" style={{ color: 'rgba(217,119,6,0.7)' }}>💛 กำไร (Owner)</div>
                <div className="space-y-1.5 text-sm">
                  <Row label="ต้นทุนสินค้า" value={`${formatMoney(Math.round(summary.landedTotal))} ฿`} muted small />
                  <Row label="กำไรสุทธิ" value={`${formatMoney(Math.round(summary.profit))} ฿`} valueColor="#fbbf24" bold />
                  <Row label="margin" value={`${summary.profitPct}%`} muted small />
                </div>
              </div>
            )}

            <button onClick={() => setShowInstModal(true)}
              className="w-full mt-4 text-xs py-2 rounded-lg transition-all"
              style={{ border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}>
              ดูตัวอย่างการแบ่งงวด →
            </button>

            <div className="mt-3 pt-3 text-xs space-y-1" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.2)' }}>
              <div>📅 ราคายืน 15 วัน</div>
              <div>🏗️ ผลิต 15-30 วันหลังมัดจำ</div>
            </div>
          </div>
        </div>
      </div>

      {/* Installment Modal */}
      {showInstModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="glass p-6 w-full max-w-md">
            <h3 className="text-base font-bold mb-1">ตารางแบ่งงวดชำระ</h3>
            <div className="text-sm mb-4" style={{ color: 'rgba(255,255,255,0.4)' }}>ยอดรวม: <span className="text-white font-semibold">{formatMoney(summary.grandTotal)} บาท</span></div>
            <div className="space-y-2 mb-4">
              {installments.map(inst => (
                <div key={inst.installment_no} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'rgba(99,102,241,0.2)', color: '#a5b4fc' }}>{inst.installment_no}</div>
                    <div>
                      <div className="text-sm font-medium">{inst.label}</div>
                      <div className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{inst.percent ? `${inst.percent}%` : 'คงเหลือ / fixed'}</div>
                    </div>
                  </div>
                  <div className="text-sm font-bold" style={{ color: '#a5b4fc' }}>{formatMoney(inst.amount)} ฿</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowInstModal(false)} className="flex-1 py-2 text-sm rounded-lg border transition-colors" style={{ borderColor: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.6)' }}>ปิด</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value, muted, small, bold, valueColor, strikeLabel }: {
  label: string; value: string; muted?: boolean; small?: boolean; bold?: boolean; valueColor?: string; strikeLabel?: boolean
}) {
  return (
    <div className={`flex justify-between ${small ? 'text-xs' : 'text-sm'}`}>
      <span className={`${strikeLabel ? 'line-through' : ''}`} style={{ color: muted ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.7)' }}>{label}</span>
      <span className={bold ? 'font-medium' : ''} style={{ color: valueColor ?? (muted ? 'rgba(255,255,255,0.4)' : 'white') }}>{value}</span>
    </div>
  )
}
