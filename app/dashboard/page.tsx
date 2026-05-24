'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Navbar from '../components/Navbar'

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=/dashboard')
    }
  }, [status, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  if (!session) {
    return null // This will be handled by the useEffect above
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)]">
      <Navbar />
      <div className="max-w-7xl mx-auto p-6 animate-fadeIn">
        <h1 className="text-3xl font-extrabold mb-8 tracking-tight bg-gradient-to-r from-white via-[var(--color-primary-light)] to-[var(--color-primary)] bg-clip-text text-transparent">
          Dashboard
        </h1>
        
        <div className="glass-card p-6 mb-8 relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute -right-24 -top-24 w-48 h-48 rounded-full bg-[var(--color-primary-glow)] filter blur-3xl pointer-events-none"></div>
          
          <h2 className="text-2xl font-bold mb-4 text-[var(--color-text-primary)]">
            Welcome back, <span className="text-[var(--color-primary-light)]">{session.user?.name}</span>!
          </h2>
          <div className="mb-6">
            <p className="text-[var(--color-text-secondary)] flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="text-[var(--color-primary)]" viewBox="0 0 24 24">
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
              </svg>
              {session.user?.email}
            </p>
          </div>
          <div className="border-t border-[var(--color-border)] pt-5">
            <h3 className="font-semibold mb-2 text-[var(--color-text-primary)] text-sm uppercase tracking-wider">Account Information</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Successfully authenticated and secured via Google OAuth.
            </p>
          </div>
        </div>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="glass-card p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold mb-4 text-[var(--color-text-primary)]">Security Status</h2>
              <div className="flex items-center gap-3 p-4 rounded-xl bg-[rgba(34,197,94,0.06)] border border-[rgba(34,197,94,0.15)] text-[var(--color-success)]">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="font-medium">Your account is secure</span>
              </div>
            </div>
          </div>
          
          <div className="glass-card p-6">
            <h2 className="text-xl font-bold mb-4 text-[var(--color-text-primary)]">Recent Activity</h2>
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-[var(--color-text-muted)] mb-3" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-[var(--color-text-secondary)]">No recent activity to display.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}