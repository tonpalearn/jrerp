import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { JobStatus } from '@/lib/supabase/types'

const VALID_TRANSITIONS: Record<string, JobStatus[]> = {
  waiting:    ['producing'],
  producing:  ['qc'],
  qc:         ['installing', 'producing'],
  installing: ['done'],
  done:       [],
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { status: newStatus } = await req.json()

  const { data: job } = await sb.from('jobs').select('status').eq('id', id).single()
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  const allowed = VALID_TRANSITIONS[job.status] ?? []
  if (!allowed.includes(newStatus)) {
    return NextResponse.json({ error: `Cannot transition ${job.status} → ${newStatus}` }, { status: 422 })
  }

  const { error } = await sb.from('jobs').update({ status: newStatus, status_updated_at: new Date().toISOString() }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({ ok: true, status: newStatus })
}
