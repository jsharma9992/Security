'use client';

import { useState } from 'react';

interface ScanFormProps {
  onScan: (url: string) => void;
  disabled?: boolean;
  onScanComplete?: () => void; // Add a callback for when scan completes
}

export default function ScanForm({ onScan, disabled = false, onScanComplete }: ScanFormProps) {
  const [url, setUrl] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let processedUrl = url.trim();
    if (processedUrl && !processedUrl.match(/^https?:\/\//i)) {
      processedUrl = 'https://' + processedUrl;
    }
    
    try {
      await onScan(processedUrl);
      
      // After scan is complete, trigger history refresh
      if (onScanComplete) {
        onScanComplete();
      }
    } catch (error) {
      console.error('Error during scan:', error);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="mb-6">
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          {/* Glow effect behind input */}
          <div className={`absolute -inset-0.5 rounded-xl bg-gradient-to-r from-[#F5921B] to-[#FF6B35] transition-opacity duration-500 blur-sm ${isFocused ? 'opacity-30' : 'opacity-0'}`} />
          
          <div className="relative flex items-center">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              required
              disabled={disabled}
              className="glow-input w-full pr-4 py-3.5 text-base relative"
              placeholder="Enter website URL (e.g., https://example.com)"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={disabled}
          className="btn-primary flex items-center gap-2 px-7 py-3.5 text-base whitespace-nowrap w-full sm:w-auto justify-center"
        >
          {disabled ? (
            <span className="relative z-10 flex items-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Scanning...
            </span>
          ) : (
            <span className="relative z-10 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
              </svg>
              Scan Website
            </span>
          )}
        </button>
      </div>
    </form>
  );
}