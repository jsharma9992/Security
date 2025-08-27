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

  if (status === 'unauthenticated') {
    router.push('/login');
    return null;
  }

  useEffect(() => {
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
    <main>
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-8">
            <div className="bg-white rounded-xl shadow-md transition-all hover:shadow-lg mb-6">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Subdomain Scanner</h2>
                <p className="mt-1 text-gray-600">
                  Discover subdomains for a target domain to identify additional attack surfaces. IP addresses and Cloudflare detection included.
                </p>
              </div>

              <div className="p-6">
                <form onSubmit={handleScan} className="mb-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-grow">
                      <input
                        type="text"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="Enter a domain (e.g., example.com)"
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={scanning}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={scanning || !domain.trim()}
                      className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {scanning ? 'Scanning...' : 'Scan Subdomains'}
                    </button>
                  </div>
                </form>

                {error && (
                  <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-md">
                    {error}
                  </div>
                )}

                {scanning && (
                  <div className="mb-6">
                    <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                      <div className="bg-blue-600 h-2.5 rounded-full animate-pulse w-full"></div>
                    </div>
                    <p className="text-sm text-gray-600 text-center">Scanning subdomains... This may take a minute.</p>
                  </div>
                )}

                {subdomains.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-3">Found {subdomains.length} subdomains:</h3>
                    
                    <div className="overflow-x-auto border border-gray-200 rounded-md">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Subdomain
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              IP Addresses
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Cloudflare
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {subdomains.map((data, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                                {data.subdomain}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-500">
                                {data.ipAddresses.length > 0 ? (
                                  <div className="max-w-xs overflow-hidden">
                                    {data.ipAddresses.join(', ')}
                                  </div>
                                ) : (
                                  <span className="text-gray-400 italic">Not resolved</span>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm">
                                {data.isCloudflare ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                    Cloudflare
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                    No
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                <a 
                                  href={`https://${data.subdomain}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline"
                                >
                                  Visit
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 flex justify-end">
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
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-opacity-50"
                      >
                        Export to CSV
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-xl shadow-md transition-all hover:shadow-lg">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Scan History</h2>
              </div>
              <div className="p-6">
                {scanHistory.length === 0 ? (
                  <p className="text-gray-500">No scan history available.</p>
                ) : (
                  <ul className="divide-y divide-gray-200">
                    {scanHistory.map((scan, index) => (
                      <li key={index} className="py-3">
                        <div className="flex justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{scan.domain}</p>
                            <p className="text-xs text-gray-500">{scan.date}</p>
                          </div>
                          <div className="text-sm text-gray-500">
                            {scan.count} subdomains
                            {scan.cloudflareCount > 0 && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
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

