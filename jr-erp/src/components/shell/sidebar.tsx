'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FileText, Receipt, CreditCard, Users, Factory, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const NAV = [
  { href: '/dashboard',  label: 'Dashboard',       icon: LayoutDashboard },
  { href: '/quotations', label: 'ใบเสนอราคา',      icon: FileText },
  { href: '/billing',    label: 'ใบวางบิล',         icon: CreditCard },
  { href: '/receipts',   label: 'ใบเสร็จ',          icon: Receipt },
  { href: '/customers',  label: 'ลูกค้า',           icon: Users },
  { href: '/jobs',       label: 'คิวงาน',           icon: Factory },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const sb = createClient()
    await sb.auth.signOut()
    router.push('/login')
  }

  return (
    <aside className="w-[220px] flex-shrink-0 flex flex-col py-5 h-screen sticky top-0"
      style={{ background: 'rgba(10,14,26,0.9)', backdropFilter: 'blur(20px)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>

      {/* Logo */}
      <div className="px-5 mb-7">
        <div className="text-lg font-bold" style={{ background: 'linear-gradient(135deg,#818cf8,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          JR ERP
        </div>
        <div className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>Aluminium & Glass</div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link key={href} href={href}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all"
              style={{
                borderLeft: `2px solid ${active ? '#6366f1' : 'transparent'}`,
                background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: active ? 'white' : 'rgba(255,255,255,0.4)',
              }}
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.8)' }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.4)' }}
            >
              <Icon size={15} />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="px-4 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <button onClick={handleLogout}
          className="flex items-center gap-2 text-sm w-full px-3 py-2 rounded-lg transition-colors"
          style={{ color: 'rgba(255,255,255,0.3)' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}>
          <LogOut size={14} />
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </aside>
  )
}
