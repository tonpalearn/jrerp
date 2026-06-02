'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const sb = createClient()
    const { error } = await sb.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false) }
    else router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center"
      style={{ background: 'linear-gradient(160deg,#080c18 0%,#0d1224 60%,#080c18 100%)' }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-3xl font-bold mb-1"
            style={{ background: 'linear-gradient(135deg,#818cf8,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            JR ERP
          </div>
          <div className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>Aluminium & Glass · เข้าสู่ระบบ</div>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="glass p-8 space-y-4">
          <div>
            <label className="text-xs block mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>อีเมล</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="input-base" placeholder="email@jr-alu.com" />
          </div>
          <div>
            <label className="text-xs block mb-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>รหัสผ่าน</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
              className="input-base" placeholder="••••••••" />
          </div>
          {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all"
            style={{ background: loading ? 'rgba(99,102,241,0.5)' : '#4f46e5', color: 'white' }}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
      </div>
    </div>
  )
}
