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
        <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
            <div className="text-center">
                <div className="flex justify-center mb-4">
                    <Image
                        src="/3.png"
                        alt="73SEC Logo"
                        width={160}
                        height={160}
                        priority
                    />
                </div>
                <h1 className="text-xl font-bold">Welcome to <span className='text-blue-600'>73Sec</span></h1>
                <p className="mt-2 text-gray-600">Sign in to your account</p>
            </div>

            {error && (
                <div className="p-4 bg-red-100 text-red-600 rounded-md">
                    {error === 'OAuthSignin' && 'Error starting OAuth sign in.'}
                    {error === 'OAuthCallback' && 'Error completing OAuth sign in.'}
                    {error === 'OAuthAccountNotLinked' && 'Account not linked. Sign in with your original provider.'}
                    {error === 'Callback' && 'Error during callback.'}
                    {error === 'OAuthCreateAccount' && 'Could not create OAuth provider account.'}
                    {error === 'EmailCreateAccount' && 'Could not create email provider account.'}
                    {error === 'Default' && 'An unknown error occurred.'}
                </div>
            )}

            <div className="space-y-4">
                <button
                    onClick={() => {
                        setIsLoading(true)
                        signIn('google', { callbackUrl })
                    }}
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-3 p-3 text-white bg-blue-600 hover:bg-blue-700 rounded-md transition"
                >
                    {isLoading ? (
                        'Signing in...'
                    ) : (
                        <>
                            <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12.545 10.239v3.821h5.445c-.712 2.315-2.647 3.972-5.445 3.972-3.332 0-6.033-2.701-6.033-6.032s2.701-6.032 6.033-6.032c1.498 0 2.866.549 3.921 1.453l2.814-2.814C17.503 2.988 15.139 2 12.545 2 7.021 2 2.543 6.477 2.543 12s4.478 10 10.002 10c8.396 0 10.249-7.85 9.426-11.748l-9.426-.013z" fill="currentColor"></path>
                            </svg>
                            Continue with Google
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}

export default function SignIn() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center p-5">
            <Suspense fallback={
                <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md flex justify-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                </div>
            }>
                <SignInContent />
            </Suspense>
        </div>
    )
}