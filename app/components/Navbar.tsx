'use client'

import { signIn, signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'

export default function Navbar() {
  const { data: session, status } = useSession()
  const loading = status === 'loading'
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  return (
    <nav className="bg-white shadow-md p-4">
      <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center">
        <Link href="/" className="text-xl font-bold flex items-center">
          <Image
            src="/3.png"
            alt="73SEC Logo"
            width={40}
            height={40}
            className="inline-block mr-2"
          />
          <span className="hidden sm:inline">Security, Redefined.</span>
        </Link>

        {/* Mobile menu button */}
        <button 
          className="md:hidden p-2 rounded-md hover:bg-gray-100 transition-colors"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-6 w-6" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            {isMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        {/* Navigation items - mobile (collapsible) and desktop */}
        <div className={`${isMenuOpen ? 'flex' : 'hidden'} md:flex w-full md:w-auto flex-col md:flex-row items-center mt-4 md:mt-0 gap-4`}>
          {loading ? (
            <div className="p-2">Loading...</div>
          ) : session ? (
            <>
              <Link href="/dashboard" className="w-full md:w-auto py-2 md:py-0 px-4 md:px-0 text-center hover:text-blue-600">
                Dashboard
              </Link>
              <Link href="/scanner" className="w-full md:w-auto py-2 md:py-0 px-4 md:px-0 text-center hover:text-blue-600">
                Website Scanner
              </Link>
              <Link href="/subdomain-scanner" className="w-full md:w-auto py-2 md:py-0 px-4 md:px-0 text-center hover:text-blue-600">
                Subdomain Scanner
              </Link>
              <div className="flex flex-col md:flex-row items-center gap-2 w-full md:w-auto">
                <div className="flex items-center gap-2 py-2">
                  {session.user?.image ? (
                    <img
                      src={session.user.image}
                      alt={session.user.name || 'User'}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                      {session.user?.name?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="text-sm">{session.user?.name}</div>
                </div>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="w-full md:w-auto px-3 py-1 text-sm bg-red-500 hover:bg-red-600 text-white rounded-md"
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={() => signIn()}
              className="w-full md:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}