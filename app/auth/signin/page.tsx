'use client'

import { signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { useState, Suspense } from 'react'
import Image from 'next/image'

// Create a client component that uses searchParams
function SignInContent() {
    const [isLoading, setIsLoading] = useState(false)
    const searchParams = useSearchParams()
    const callbackUrl = searchParams.get('callbackUrl') || '/'
    const error = searchParams.get('error')

    return (
        <div className="w-full max-w-md p-8 space-y-8 glass-card relative overflow-hidden animate-slideUp">
            {/* Subtle background glow */}
            <div className="absolute -right-16 -top-16 w-36 h-36 rounded-full bg-[var(--color-primary-glow)] filter blur-3xl pointer-events-none"></div>
            
            <div className="text-center relative">
                <div className="flex justify-center mb-6">
                    <div className="relative">
                        <div className="absolute -inset-2 rounded-full bg-[var(--color-primary-glow)] opacity-30 blur-xl animate-pulse"></div>
                        <Image
                            src="/3.png"
                            alt="73SEC Logo"
                            width={120}
                            height={120}
                            priority
                            className="relative drop-shadow-[0_0_20px_rgba(245,146,27,0.2)]"
                        />
                    </div>
                </div>
                <h1 className="text-2xl font-black text-[var(--color-text-primary)]">
                    Welcome to <span className="gradient-text">73SEC</span>
                </h1>
                <p className="mt-2 text-sm text-[var(--color-text-secondary)]">Sign in to access your security intelligence suite</p>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-[rgba(239,68,68,0.06)] border border-[rgba(239,68,68,0.15)] text-[var(--color-danger)] text-xs animate-fadeIn">
                    {error === 'OAuthSignin' && 'Error starting OAuth sign in.'}
                    {error === 'OAuthCallback' && 'Error completing OAuth sign in.'}
                    {error === 'OAuthAccountNotLinked' && 'Account not linked. Sign in with your original provider.'}
                    {error === 'Callback' && 'Error during callback.'}
                    {error === 'OAuthCreateAccount' && 'Could not create OAuth provider account.'}
                    {error === 'EmailCreateAccount' && 'Could not create email provider account.'}
                    {error === 'Default' && 'An unknown error occurred.'}
                </div>
            )}

            <div className="space-y-4 relative">
                <button
                    onClick={() => {
                        setIsLoading(true)
                        signIn('google', { callbackUrl })
                    }}
                    disabled={isLoading}
                    className="btn-primary w-full flex items-center justify-center gap-3 py-3.5 text-base shadow-[0_0_20px_rgba(245,146,27,0.15)]"
                >
                    {isLoading ? (
                        <>
                            <div className="spinner spinner-sm animate-spin mr-1"></div>
                            <span>Signing in...</span>
                        </>
                    ) : (
                        <>
                            <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24" className="shrink-0 text-white">
                                <path d="M12.545 10.239v3.821h5.445c-.712 2.315-2.647 3.972-5.445 3.972-3.332 0-6.033-2.701-6.033-6.032s2.701-6.032 6.033-6.032c1.498 0 2.866.549 3.921 1.453l2.814-2.814C17.503 2.988 15.139 2 12.545 2 7.021 2 2.543 6.477 2.543 12s4.478 10 10.002 10c8.396 0 10.249-7.85 9.426-11.748l-9.426-.013z" fill="currentColor"></path>
                            </svg>
                            <span>Continue with Google</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}

export default function SignIn() {
    return (
        <div className="min-h-screen bg-[var(--color-bg-base)] flex flex-col items-center justify-center p-5 relative overflow-hidden">
            {/* Background Glow Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[350px] h-[350px] rounded-full bg-[rgba(245,146,27,0.04)] blur-[100px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-[rgba(255,107,53,0.03)] blur-[120px] pointer-events-none"></div>

            <Suspense fallback={
                <div className="w-full max-w-md p-8 glass-card flex flex-col items-center justify-center min-h-[300px]">
                    <div className="spinner mb-3"></div>
                    <p className="text-sm text-[var(--color-text-secondary)]">Preparing secure sign in...</p>
                </div>
            }>
                <SignInContent />
            </Suspense>
        </div>
    )
}