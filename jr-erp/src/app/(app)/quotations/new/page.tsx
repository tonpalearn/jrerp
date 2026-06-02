import { createClient } from '@/lib/supabase/server'
import QuotationForm from '../quotation-form'

export default async function NewQuotationPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>
}) {
  const params = await searchParams
  const sb = await createClient()
  const { data: customers } = await sb.from('customers').select('id,name,customer_type,address,phone').order('name')
  const { data: { user } } = await sb.auth.getUser()
  const { data: profileData } = await sb.from('users').select('role').eq('id', user?.id ?? '').single()
  const profile = profileData as { role: string } | null

  return (
    <QuotationForm
      customers={customers ?? []}
      defaultCustomerId={params.customer}
      userRole={profile?.role ?? 'sales'}
    />
  )
}
