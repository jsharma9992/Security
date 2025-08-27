'use client';

import { useState } from 'react';

interface SubdomainScannerProps {
  url: string;
  onScanComplete?: (subdomains: string[]) => void;
}

export default function SubdomainScanner({ url, onScanComplete }: SubdomainScannerProps) {
  const [scanning, setScanning] = useState(false);
  const [subdomains, setSubdomains] = useState<string[]>([]);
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
      setSubdomains(data.subdomains || []);
      
      if (onScanComplete) {
        onScanComplete(data.subdomains || []);
      }
    } catch (err) {
      console.error('Subdomain scan error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setScanning(false);
    }
  };
  
  return (
    <div className="mt-6 border-t pt-6">
      <h3 className="text-lg font-medium text-gray-900 mb-3">Subdomain Scanner</h3>
      <p className="text-sm text-gray-600 mb-4">
        Discover subdomains associated with this domain to identify additional attack surfaces.
      </p>
      
      <button
        onClick={handleScan}
        disabled={scanning || !url}
        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {scanning ? 'Scanning...' : 'Scan for Subdomains'}
      </button>
      
      {error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      
      {subdomains.length > 0 && (
        <div className="mt-4">
          <h4 className="text-md font-medium mb-2">Found {subdomains.length} subdomains:</h4>
          <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md">
            <ul className="divide-y divide-gray-200">
              {subdomains.map((subdomain, index) => (
                <li key={index} className="p-3 hover:bg-gray-50">
                  <a 
                    href={`https://${subdomain}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {subdomain}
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