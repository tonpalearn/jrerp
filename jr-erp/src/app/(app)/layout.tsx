import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/shell/sidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="flex h-screen overflow-hidden"
      style={{ background: 'linear-gradient(160deg,#080c18 0%,#0d1224 60%,#080c18 100%)' }}>
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-[1100px]">
          {children}
        </div>
      </main>
    </div>
  )
}
