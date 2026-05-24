import Image from "next/image";
import Navbar from "./components/Navbar";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/options"; 

export default async function Home() {
  // Get the user session
  const session = await getServerSession(authOptions);
  const isAuthenticated = !!session;

  return (
    <main className="min-h-screen bg-[#0a0a0f] relative overflow-hidden">
      <Navbar />

      {/* Animated background glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-[rgba(245,146,27,0.06)] blur-[120px] animate-float" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[rgba(255,107,53,0.04)] blur-[150px]" style={{ animationDelay: '1.5s', animation: 'float 4s ease-in-out infinite' }} />
        <div className="absolute top-[40%] left-[50%] w-[300px] h-[300px] rounded-full bg-[rgba(245,146,27,0.03)] blur-[100px]" style={{ animationDelay: '3s', animation: 'float 5s ease-in-out infinite' }} />
      </div>

      {/* Grid lines background */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(245,146,27,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(245,146,27,0.5) 1px, transparent 1px)`,
          backgroundSize: '80px 80px'
        }}
      />

      {/* Hero Section */}
      <div className="relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 sm:px-6">
        <div className="text-center max-w-4xl animate-slideUp">
          {/* Logo */}
          <div className="mb-8 relative inline-block">
            <div className="absolute -inset-4 rounded-full bg-gradient-to-r from-[#F5921B] to-[#FF6B35] opacity-20 blur-2xl animate-pulseGlow" />
            <Image
              src="/3.png"
              alt="73SEC Logo"
              width={120}
              height={120}
              priority
              className="relative drop-shadow-[0_0_30px_rgba(245,146,27,0.3)]"
            />
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-black mb-6 tracking-tight leading-tight">
            <span className="text-[#F0F0F5]">Security,</span>
            <br />
            <span className="gradient-text">Redefined.</span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-[#8888A0] mb-10 max-w-2xl mx-auto leading-relaxed font-light">
            Your comprehensive cybersecurity platform for vulnerability scanning, 
            subdomain discovery, and technology detection — all in one place.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard"
              className="btn-primary text-base px-8 py-3.5 flex items-center gap-2 animate-pulseGlow"
            >
              <span className="relative z-10 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                </svg>
                Go to Dashboard
              </span>
            </Link>
            {!isAuthenticated && (
              <Link
                href="/auth/signin"
                className="btn-secondary text-base px-8 py-3.5 flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#F5921B]" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1zm7.707 3.293a1 1 0 010 1.414L9.414 9H17a1 1 0 110 2H9.414l1.293 1.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Feature Cards */}
        <div className="relative mt-20 w-full max-w-5xl grid grid-cols-1 sm:grid-cols-3 gap-5 px-4 stagger-children">
          {/* Card 1 */}
          <div className="glass-card p-6 group cursor-default">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[rgba(245,146,27,0.2)] to-[rgba(255,107,53,0.1)] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#F5921B]" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[#F0F0F5] mb-2">Tech Scanner</h3>
            <p className="text-sm text-[#8888A0] leading-relaxed">Detect technologies, frameworks, and libraries used by any website with confidence scoring.</p>
          </div>

          {/* Card 2 */}
          <div className="glass-card p-6 group cursor-default">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[rgba(245,146,27,0.2)] to-[rgba(255,107,53,0.1)] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#F5921B]" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.083 9h1.946c.089-1.546.383-2.97.837-4.118A6.004 6.004 0 004.083 9zM10 2a8 8 0 100 16 8 8 0 000-16zm0 2c-.076 0-.232.032-.465.262-.238.234-.497.623-.737 1.182-.389.907-.706 2.142-.766 3.556h3.936c-.06-1.414-.377-2.649-.766-3.556-.24-.56-.5-.948-.737-1.182C10.232 4.032 10.076 4 10 4zm3.971 5c-.089-1.546-.383-2.97-.837-4.118A6.004 6.004 0 0115.917 9h-1.946zm-2.003 2H8.032c.06 1.414.377 2.649.766 3.556.24.56.5.948.737 1.182.233.23.389.262.465.262.076 0 .232-.032.465-.262.238-.234.497-.623.737-1.182.389-.907.706-2.142.766-3.556zm1.166 4.118c.454-1.147.748-2.572.837-4.118h1.946a6.004 6.004 0 01-2.783 4.118zm-6.268 0C6.412 13.97 6.118 12.546 6.03 11H4.083a6.004 6.004 0 002.783 4.118z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[#F0F0F5] mb-2">Subdomain Discovery</h3>
            <p className="text-sm text-[#8888A0] leading-relaxed">Uncover hidden subdomains and map out the full attack surface with IP detection.</p>
          </div>

          {/* Card 3 */}
          <div className="glass-card p-6 group cursor-default">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[rgba(245,146,27,0.2)] to-[rgba(255,107,53,0.1)] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#F5921B]" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[#F0F0F5] mb-2">CVE Database</h3>
            <p className="text-sm text-[#8888A0] leading-relaxed">Cross-reference detected technologies against the official CVE database for known vulnerabilities.</p>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a0a0f] to-transparent pointer-events-none" />
      </div>
    </main>
  );
}