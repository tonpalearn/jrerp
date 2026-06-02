import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { calcInstallments } from '@/lib/billing/installments'

export async function POST(req: NextRequest) {
  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { quotation_id } = await req.json()

  const { data: qt } = await sb.from('quotations').select('*').eq('id', quotation_id).single()
  if (!qt || qt.status !== 'approved') return NextResponse.json({ error: 'Quotation not approved' }, { status: 400 })

  const { data: docNo } = await sb.rpc('next_doc_no', { p_prefix: 'BL' })
  const { data: bl, error } = await sb.from('billings').insert({
    doc_no: docNo, quotation_id, customer_id: qt.customer_id,
    vat_option: qt.vat_option, grand_total: qt.grand_total,
    status: 'draft', created_by: user.id,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  const insts = calcInstallments(qt.grand_total)
  await sb.from('billing_installments').insert(
    insts.map(i => ({ billing_id: bl.id, installment_no: i.installment_no, label: i.label, percent: i.percent, amount: i.amount, status: 'pending' }))
  )

  return NextResponse.json({ id: bl.id, doc_no: bl.doc_no }, { status: 201 })
}
