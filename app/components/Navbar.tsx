'use client'

import { signIn, signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'

export default function Navbar() {
  const { data: session, status } = useSession()
  const loading = status === 'loading'
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  const navLinkStyle = "relative py-2 px-3 text-sm font-medium text-slate-700 transition-all duration-300 rounded-lg hover:text-[#F5921B] hover:bg-[rgba(245,146,27,0.08)]"

  return (
    <nav
      className={`sticky top-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-[rgba(255,255,255,0.92)] backdrop-blur-xl shadow-[0_4px_24px_rgba(15,23,42,0.08)] border-b border-[rgba(15,23,42,0.08)]'
          : 'bg-[rgba(255,255,255,0.8)] backdrop-blur-md border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="absolute -inset-1.5 rounded-full bg-gradient-to-r from-[#F5921B] to-[#FF6B35] opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-500" />
              <Image
                src="/3.png"
                alt="Security Logo"
                width={46}
                height={46}
                className="relative rounded-lg transition-transform duration-300 group-hover:scale-105 shrink-0"
              />
            </div>
            <span className="hidden sm:flex flex-col justify-center leading-none tracking-tight">
              <span className="text-[1.15rem] font-bold">
                <span className="gradient-text">Security</span>
              </span>
              <span className="mt-1 text-[0.8rem] font-normal text-slate-500 whitespace-nowrap">
                Security, Redefined.
              </span>
            </span>
          </Link>

          {/* Mobile menu button */}
          <button
            className="md:hidden relative w-10 h-10 flex items-center justify-center rounded-xl bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(245,146,27,0.1)] border border-[rgba(255,255,255,0.08)] transition-all duration-300"
            onClick={toggleMenu}
            aria-label="Toggle menu"
          >
              <div className="relative w-5 h-4 flex flex-col justify-between">
              <span className={`block h-0.5 w-full bg-slate-800 rounded-full transition-all duration-300 origin-center ${isMenuOpen ? 'rotate-45 translate-y-[7px]' : ''}`} />
              <span className={`block h-0.5 w-full bg-slate-800 rounded-full transition-all duration-300 ${isMenuOpen ? 'opacity-0 scale-0' : ''}`} />
              <span className={`block h-0.5 w-full bg-slate-800 rounded-full transition-all duration-300 origin-center ${isMenuOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
            </div>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {loading ? (
              <div className="flex items-center gap-2 px-4">
                <div className="spinner-sm" />
                <span className="text-sm text-[#8888A0]">Loading...</span>
              </div>
            ) : session ? (
              <>
                <Link href="/dashboard" className={navLinkStyle}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline mr-1.5 -mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                  Dashboard
                </Link>
                <Link href="/scanner" className={navLinkStyle}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline mr-1.5 -mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                  </svg>
                  Scanner
                </Link>
                <Link href="/subdomain-scanner" className={navLinkStyle}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline mr-1.5 -mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4.083 9h1.946c.089-1.546.383-2.97.837-4.118A6.004 6.004 0 004.083 9zM10 2a8 8 0 100 16 8 8 0 000-16zm0 2c-.076 0-.232.032-.465.262-.238.234-.497.623-.737 1.182-.389.907-.706 2.142-.766 3.556h3.936c-.06-1.414-.377-2.649-.766-3.556-.24-.56-.5-.948-.737-1.182C10.232 4.032 10.076 4 10 4zm3.971 5c-.089-1.546-.383-2.97-.837-4.118A6.004 6.004 0 0115.917 9h-1.946zm-2.003 2H8.032c.06 1.414.377 2.649.766 3.556.24.56.5.948.737 1.182.233.23.389.262.465.262.076 0 .232-.032.465-.262.238-.234.497-.623.737-1.182.389-.907.706-2.142.766-3.556zm1.166 4.118c.454-1.147.748-2.572.837-4.118h1.946a6.004 6.004 0 01-2.783 4.118zm-6.268 0C6.412 13.97 6.118 12.546 6.03 11H4.083a6.004 6.004 0 002.783 4.118z" clipRule="evenodd" />
                  </svg>
                  Subdomains
                </Link>

                <div className="w-px h-8 bg-[rgba(15,23,42,0.08)] mx-2" />

                <div className="flex items-center gap-4 ml-6">
                  <div className="flex items-center gap-2.5">
                    {session.user?.image ? (
                      <img
                        src={session.user.image}
                        alt={session.user.name || 'User'}
                        width={32}
                        height={32}
                        className="rounded-full ring-2 ring-[rgba(245,146,27,0.3)] ring-offset-2 ring-offset-white"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#F5921B] to-[#FF6B35] flex items-center justify-center text-sm font-semibold text-white">
                        {session.user?.name?.charAt(0) || 'U'}
                      </div>
                    )}
                    <span className="text-sm font-medium text-slate-900 max-w-[120px] truncate">
                      {session.user?.name}
                    </span>
                  </div>
                  <button
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="px-5 py-1.5 text-sm font-semibold rounded-full bg-white text-slate-700 border border-[rgba(15,23,42,0.08)] shadow-sm hover:shadow-md hover:scale-[1.02] transform-gpu transition-transform duration-200 focus:outline-none focus:ring-2 focus:ring-[rgba(245,146,27,0.12)]"
                    title="Sign out"
                  >
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                className="btn-primary text-sm px-5 py-2"
              >
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-400 ease-in-out ${
          isMenuOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
              <div className="px-4 pb-4 pt-2 space-y-1 border-t border-[rgba(15,23,42,0.08)] bg-[rgba(255,255,255,0.96)] backdrop-blur-xl">
          {loading ? (
            <div className="flex items-center justify-center py-4">
              <div className="spinner-sm" />
            </div>
          ) : session ? (
            <div className="animate-slideDown space-y-1">
              <div className="flex items-center gap-3 p-3 mb-2 rounded-xl bg-[rgba(15,23,42,0.03)]">
                {session.user?.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || 'User'}
                    width={36}
                    height={36}
                    className="rounded-full ring-2 ring-[rgba(245,146,27,0.3)]"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F5921B] to-[#FF6B35] flex items-center justify-center text-sm font-semibold text-white">
                    {session.user?.name?.charAt(0) || 'U'}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-slate-900">{session.user?.name}</p>
                  <p className="text-xs text-slate-500">{session.user?.email}</p>
                </div>
              </div>

              <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} className="block py-2.5 px-3 text-sm font-medium rounded-lg hover:bg-[rgba(245,146,27,0.08)] hover:text-[#F5921B] transition-all">
                Dashboard
              </Link>
              <Link href="/scanner" onClick={() => setIsMenuOpen(false)} className="block py-2.5 px-3 text-sm font-medium rounded-lg hover:bg-[rgba(245,146,27,0.08)] hover:text-[#F5921B] transition-all">
                Website Scanner
              </Link>
              <Link href="/subdomain-scanner" onClick={() => setIsMenuOpen(false)} className="block py-2.5 px-3 text-sm font-medium rounded-lg hover:bg-[rgba(245,146,27,0.08)] hover:text-[#F5921B] transition-all">
                Subdomain Scanner
              </Link>

              <hr className="divider my-2" />
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="w-full py-3 px-4 text-sm font-semibold rounded-full text-slate-700 border border-[rgba(15,23,42,0.06)] bg-white hover:bg-slate-50 transition-all"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="py-3">
              <button
                onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                className="btn-primary w-full text-sm py-2.5 text-center"
              >
                <span>Sign in</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}