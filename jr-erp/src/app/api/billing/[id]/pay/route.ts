import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { installment_id, payment_method } = body

  // Mark installment paid
  const { error } = await sb.from('billing_installments')
    .update({ status: 'paid', paid_at: new Date().toISOString(), payment_method: payment_method ?? 'transfer' })
    .eq('id', installment_id).eq('billing_id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  // Create receipt
  const { data: docNo } = await sb.rpc('next_doc_no', { p_prefix: 'INV' })
  const { data: inst } = await sb.from('billing_installments').select('*, billings(customer_id)').eq('id', installment_id).single()
  await sb.from('receipts').insert({
    doc_no: docNo, installment_id,
    customer_id: (inst as any)?.billings?.customer_id,
    amount: inst?.amount ?? 0, payment_method: payment_method ?? 'transfer',
    created_by: user.id,
  })

  // Update billing status
  const { data: allInsts } = await sb.from('billing_installments').select('status').eq('billing_id', id)
  const allPaid = (allInsts ?? []).every(i => i.status === 'paid')
  await sb.from('billings').update({ status: allPaid ? 'paid' : 'partially_paid' }).eq('id', id)

  return NextResponse.json({ ok: true })
}
