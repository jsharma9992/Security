'use client';

import { useState } from 'react';

interface SubdomainResult {
  subdomain: string;
  ipAddresses: string[];
  isCloudflare: boolean;
}

interface SubdomainScannerProps {
  url: string;
  onScanComplete?: (subdomains: SubdomainResult[]) => void;
}

export default function SubdomainScanner({ url, onScanComplete }: SubdomainScannerProps) {
  const [scanning, setScanning] = useState(false);
  const [subdomains, setSubdomains] = useState<SubdomainResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async () => {
    if (!url) return;
    
    setScanning(true);
    setError(null);
    
    try {
      const domain = new URL(url).hostname;
      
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
      const normalizedSubdomains: SubdomainResult[] = Array.isArray(data.subdomains)
        ? data.subdomains.map((entry: SubdomainResult | string) => {
            if (typeof entry === 'string') {
              return {
                subdomain: entry,
                ipAddresses: [],
                isCloudflare: false,
              };
            }

            return {
              subdomain: entry.subdomain,
              ipAddresses: Array.isArray(entry.ipAddresses) ? entry.ipAddresses : [],
              isCloudflare: Boolean(entry.isCloudflare),
            };
          })
        : [];

      setSubdomains(normalizedSubdomains);
      
      if (onScanComplete) {
        onScanComplete(normalizedSubdomains);
      }
    } catch (err) {
      console.error('Subdomain scan error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setScanning(false);
    }
  };
  
  return (
    <div className="mt-8 border-t border-[var(--color-border)] pt-8">
      <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-2 tracking-tight">
        Subdomain Scanner
      </h3>
      <p className="text-sm text-[var(--color-text-secondary)] mb-5 leading-relaxed">
        Discover subdomains associated with this domain to map and secure all exposed access points.
      </p>
      
      <button
        onClick={handleScan}
        disabled={scanning || !url}
        className="btn-primary flex items-center gap-2 px-5 py-2.5"
      >
        {scanning ? (
          <>
            <div className="spinner spinner-sm animate-spin mr-1"></div>
            <span>Mapping Subdomains...</span>
          </>
        ) : (
          <span>Scan for Subdomains</span>
        )}
      </button>
      
      {error && (
        <div className="mt-5 p-4 rounded-xl bg-[rgba(239,68,68,0.06)] border border-[rgba(239,68,68,0.15)] text-[var(--color-danger)] text-sm animate-fadeIn">
          {error}
        </div>
      )}
      
      {subdomains.length > 0 && (
        <div className="mt-6 animate-fadeIn">
          <h4 className="text-sm font-semibold mb-3 text-[var(--color-text-primary)] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-success)]"></span>
            Found {subdomains.length} subdomains:
          </h4>
          <div className="max-h-60 overflow-y-auto border border-[var(--color-border)] rounded-xl bg-[rgba(0,0,0,0.15)]">
            <ul className="divide-y divide-[var(--color-border)]">
              {subdomains.map((subdomain, index) => (
                <li key={index} className="p-3 hover:bg-[rgba(255,255,255,0.02)] transition-colors flex items-center justify-between text-sm">
                  <div className="min-w-0 pr-3">
                    <span className="block text-[var(--color-text-primary)] font-mono truncate">{subdomain.subdomain}</span>
                    <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-[var(--color-text-secondary)]">
                      {subdomain.ipAddresses.length > 0 ? (
                        <span className="max-w-[18rem] truncate" title={subdomain.ipAddresses.join(', ')}>
                          {subdomain.ipAddresses.join(', ')}
                        </span>
                      ) : (
                        <span className="italic text-[var(--color-text-muted)]">No IPs resolved</span>
                      )}
                      <span className={`badge ${subdomain.isCloudflare ? 'badge-orange' : 'badge-gray'}`}>
                        {subdomain.isCloudflare ? 'Cloudflare' : 'Direct'}
                      </span>
                    </div>
                  </div>
                  <a 
                    href={`https://${subdomain.subdomain}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[var(--color-primary-light)] hover:text-[var(--color-primary)] font-semibold transition-colors flex items-center gap-1 shrink-0"
                  >
                    Visit
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}