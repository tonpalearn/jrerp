import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const sb = await createClient()
  const { data, error } = await sb.from('quotations').select('*, customers(name)').order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { customer_id, job_name, customer_type, vat_option, install_by_customer, scaffold_surcharge, grand_total, status, lines } = body

  // Generate doc_no
  const { data: docNo } = await sb.rpc('next_doc_no', { p_prefix: 'QT' })

  // Insert quotation
  const { data: qt, error: qtErr } = await sb.from('quotations').insert({
    doc_no: docNo, revision: 0, customer_id, job_name, customer_type, vat_option,
    install_by_customer, scaffold_surcharge: scaffold_surcharge ?? 0,
    grand_total, status: status ?? 'draft',
    valid_until: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    created_by: user.id,
  }).select().single()

  if (qtErr) return NextResponse.json({ error: qtErr.message }, { status: 400 })

  // Insert lines
  if (lines?.length) {
    const { error: lErr } = await sb.from('quotation_lines').insert(
      lines.map((l: any, i: number) => ({
        quotation_id: qt.id, line_no: i + 1,
        position_name: l.position_name, product_model: l.product_model,
        width_m: l.width_m, height_m: l.height_m, area_sqm: l.area_sqm,
        fabric_type: l.fabric_type, control_system: l.control_system,
        unit_price: l.unit_price, line_total: l.line_total, landed_cost: l.landed_cost,
      }))
    )
    if (lErr) return NextResponse.json({ error: lErr.message }, { status: 400 })
  }

  // Auto-create job if approved
  if (status === 'approved') {
    await sb.from('jobs').insert({
      quotation_id: qt.id, customer_id, status: 'waiting', created_by: user.id,
    })
  }

  return NextResponse.json({ id: qt.id, doc_no: qt.doc_no }, { status: 201 })
}
