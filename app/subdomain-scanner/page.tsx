'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/app/components/Navbar';

interface SubdomainData {
  subdomain: string;
  ipAddresses: string[];
  isCloudflare: boolean;
}

export default function SubdomainScannerPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [domain, setDomain] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subdomains, setSubdomains] = useState<SubdomainData[]>([]);
  const [scanHistory, setScanHistory] = useState<Array<{domain: string, count: number, date: string, cloudflareCount: number}>>([]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    }
    if (status === 'authenticated') {
      fetchScanHistory();
    }
  }, [status]);

  const fetchScanHistory = async () => {
    try {
      const response = await fetch('/api/subdomain-scanner/history');
      if (!response.ok) throw new Error('Failed to fetch scan history');
      const data = await response.json();
      setScanHistory(data.history || []);
    } catch (err) {
      console.error('Error fetching scan history:', err);
    }
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!domain.trim()) {
      setError('Please enter a domain');
      return;
    }

    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
    if (!domainRegex.test(domain)) {
      setError('Please enter a valid domain (e.g., example.com)');
      return;
    }

    setScanning(true);
    setError(null);
    setSubdomains([]);
    
    try {
      const response = await fetch('/api/subdomain-scanner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ domain }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to scan subdomains');
      }
      
      const data = await response.json();
      setSubdomains(data.subdomains || []);
      
      fetchScanHistory();
    } catch (err) {
      console.error('Subdomain scan error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred during scanning');
    } finally {
      setScanning(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)]">
      <Navbar />
      <div className="container mx-auto px-4 py-8 animate-fadeIn">
        <div className="grid grid-cols-12 gap-8">
          {/* Main Scanner Section */}
          <div className="col-span-12 lg:col-span-8">
            <div className="glass-card mb-8 overflow-hidden relative">
              {/* Subtle background glow */}
              <div className="absolute -left-12 -top-12 w-32 h-32 rounded-full bg-[var(--color-primary-glow)] filter blur-2xl pointer-events-none"></div>
              
              <div className="p-6 border-b border-[var(--color-border)] relative">
                <h2 className="text-2xl font-extrabold bg-gradient-to-r from-white to-[var(--color-primary-light)] bg-clip-text text-transparent tracking-tight">
                  Subdomain Scanner
                </h2>
                <p className="mt-2 text-[var(--color-text-secondary)] text-sm leading-relaxed">
                  Discover subdomains for a target domain to map your attack surface, retrieve active IP addresses, and detect Cloudflare proxies.
                </p>
              </div>

              <div className="p-6 bg-[rgba(255,255,255,0.01)]">
                <form onSubmit={handleScan} className="mb-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-grow">
                      <input
                        type="text"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="Enter a domain (e.g., example.com)"
                        className="glow-input w-full"
                        disabled={scanning}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={scanning || !domain.trim()}
                      className="btn-primary shrink-0 flex items-center justify-center"
                    >
                      {scanning ? (
                        <>
                          <div className="spinner spinner-sm animate-spin mr-2"></div>
                          <span>Scanning...</span>
                        </>
                      ) : (
                        <span>Scan Subdomains</span>
                      )}
                    </button>
                  </div>
                </form>

                {error && (
                  <div className="mb-6 p-4 rounded-xl bg-[rgba(239,68,68,0.06)] border border-[rgba(239,68,68,0.15)] text-[var(--color-danger)] text-sm animate-fadeIn">
                    {error}
                  </div>
                )}

                {scanning && (
                  <div className="mb-8 p-6 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[var(--color-border)] animate-fadeIn">
                    <div className="w-full bg-[rgba(255,255,255,0.05)] rounded-full h-2 mb-3 relative overflow-hidden">
                      <div className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] h-full rounded-full animate-shimmer absolute inset-0" style={{ width: '100%', backgroundSize: '200% 100%' }}></div>
                    </div>
                    <p className="text-sm text-[var(--color-text-secondary)] text-center font-medium">
                      Actively scanning DNS records and mapping subdomains... This might take up to a minute.
                    </p>
                  </div>
                )}

                {subdomains.length > 0 && (
                  <div className="mb-6 animate-fadeIn">
                    <h3 className="text-lg font-bold mb-4 text-[var(--color-text-primary)] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-success)] animate-pulse"></span>
                      Discovered {subdomains.length} Subdomains
                    </h3>
                    
                    <div className="overflow-x-auto border border-[var(--color-border)] rounded-xl bg-[rgba(0,0,0,0.15)]">
                      <table className="dark-table">
                        <thead>
                          <tr>
                            <th>Subdomain</th>
                            <th>IP Addresses</th>
                            <th>Cloudflare</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subdomains.map((data, index) => (
                            <tr key={index}>
                              <td className="font-semibold text-[var(--color-text-primary)] font-mono">
                                {data.subdomain}
                              </td>
                              <td className="text-[var(--color-text-secondary)] font-mono text-xs">
                                {data.ipAddresses.length > 0 ? (
                                  <div className="max-w-xs truncate" title={data.ipAddresses.join(', ')}>
                                    {data.ipAddresses.join(', ')}
                                  </div>
                                ) : (
                                  <span className="text-[var(--color-text-muted)] italic">Unresolved</span>
                                )}
                              </td>
                              <td>
                                {data.isCloudflare ? (
                                  <span className="badge badge-orange font-semibold">
                                    Cloudflare
                                  </span>
                                ) : (
                                  <span className="badge badge-gray">
                                    No Proxy
                                  </span>
                                )}
                              </td>
                              <td>
                                <a 
                                  href={`https://${data.subdomain}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-[var(--color-primary-light)] hover:text-[var(--color-primary)] font-semibold transition-colors flex items-center gap-1 text-sm"
                                >
                                  Visit
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                  </svg>
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <button
                        onClick={() => {
                          const csvHeader = "Subdomain,IPAddresses,Cloudflare\n";
                          const csvContent = subdomains.map(data => 
                            `${data.subdomain},"${data.ipAddresses.join('; ')}",${ data.isCloudflare ? "Yes" : "No"}`
                          ).join('\n');
                          
                          const blob = new Blob([csvHeader + csvContent], { type: 'text/csv' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `subdomains-${domain}-${new Date().toISOString().split('T')[0]}.csv`;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                        }}
                        className="btn-secondary flex items-center gap-2 py-2 px-4 text-xs font-semibold"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Export to CSV
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Right Side Panel - History */}
          <div className="col-span-12 lg:col-span-4">
            <div className="glass-card relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-32 h-32 rounded-full bg-[var(--color-primary-glow)] filter blur-2xl pointer-events-none"></div>
              
              <div className="p-5 border-b border-[var(--color-border)] relative">
                <h2 className="text-lg font-bold text-[var(--color-text-primary)] tracking-tight">
                  Scan History
                </h2>
              </div>
              
              <div className="p-5 bg-[rgba(255,255,255,0.01)] relative">
                {scanHistory.length === 0 ? (
                  <div className="py-8 text-center text-[var(--color-text-secondary)] text-sm">
                    No scan history available.
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--color-border)] max-h-[calc(100vh-20rem)] overflow-y-auto">
                    {scanHistory.map((scan, index) => (
                      <li key={index} className="py-4 hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between min-w-0">
                            <p className="text-sm font-semibold text-[var(--color-text-primary)] truncate font-mono" title={scan.domain}>
                              {scan.domain}
                            </p>
                            <span className="badge badge-gray text-[10px] shrink-0 font-medium font-mono">
                              {scan.count} subdomains
                            </span>
                          </div>
                          
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-[var(--color-text-secondary)]">
                              {new Date(scan.date).toLocaleDateString()}
                            </span>
                            {scan.cloudflareCount > 0 && (
                              <span className="badge badge-orange font-semibold scale-90 origin-right">
                                {scan.cloudflareCount} Cloudflare
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

