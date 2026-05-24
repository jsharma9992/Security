'use client';

import { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Navbar from '@/app/components/Navbar';
import ScanForm from '@/app/components/scanner/ScanForm';
import ScanHistory from '@/app/components/scanner/ScanHistory';
import ScanProgress from '@/app/components/scanner/ScanProgress';
import ScanResults from '@/app/components/scanner/ScanResults';
import SubdomainScanner from '@/app/components/scanner/SubdomainScanner';

// Define the ref type to match the exported interface from ScanHistory
interface ScanHistoryRefHandle {
  refreshHistory: () => void;
}

export default function ScannerPage() {
  const { data: session } = useSession();
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanResults, setScanResults] = useState(null);
  const [scannedUrl, setScannedUrl] = useState('');
  
  // Create ref with the proper type
  const scanHistoryRef = useRef<ScanHistoryRefHandle>(null);
  
  const handleScan = async (url: string) => {
    setScanning(true);
    setProgress(0);
    setScanResults(null);
    setScannedUrl(url);
    
    // Simulate progress updates
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) {
          clearInterval(progressInterval);
          return 95;
        }
        return prev + 5;
      });
    }, 300);
    
    try {
      const response = await fetch('/api/scanner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });
      
      if (!response.ok) {
        throw new Error('Scan failed');
      }
      
      const data = await response.json();
      setScanResults(data);
      
      // Set progress to 100% when complete
      clearInterval(progressInterval);
      setProgress(100);
      
      // Wait a moment then clear the scanning state
      setTimeout(() => {
        setScanning(false);
      }, 500);
      
    } catch (error) {
      console.error('Error during scan:', error);
      clearInterval(progressInterval);
      setScanning(false);
    }
  };
  
  const refreshScanHistory = () => {
    // Use the ref to call refreshHistory on the ScanHistory component
    if (scanHistoryRef.current) {
      scanHistoryRef.current.refreshHistory();
    }
  };
  
  return (
    <main className="min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)]">
      <Navbar />
      <div className="container mx-auto px-4 py-8 animate-fadeIn">
        <div className="grid grid-cols-12 gap-8">
          {/* Main Scanner Area */}
          <div className="col-span-12 xl:col-span-8">
            <div className="glass-card mb-8 overflow-hidden relative">
              {/* Top accent glow */}
              <div className="absolute -left-12 -top-12 w-32 h-32 rounded-full bg-[var(--color-primary-glow)] filter blur-2xl pointer-events-none"></div>
              
              <div className="p-6 border-b border-[var(--color-border)] relative">
                <h2 className="text-2xl font-extrabold bg-gradient-to-r from-white to-[var(--color-primary-light)] bg-clip-text text-transparent tracking-tight">
                  Technology Stack Detector
                </h2>
                <p className="mt-2 text-[var(--color-text-secondary)] text-sm leading-relaxed">
                  Analyze and detect technologies used in any website to find bugs and research vulnerabilities at the{' '}
                  <a href="https://cve.mitre.org/" target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary-light)] hover:text-[var(--color-primary)] font-semibold underline underline-offset-4 transition-colors">
                    OFFICIAL CVE database
                  </a>.
                </p>
              </div>

              <div className="p-6 bg-[rgba(255,255,255,0.01)]">
                <ScanForm 
                  onScan={handleScan} 
                  disabled={scanning} 
                  onScanComplete={refreshScanHistory} 
                />
                
                {scanning && (
                  <div className="mt-8">
                    <ScanProgress progress={progress} />
                  </div>
                )}
                
                {!scanning && scanResults && (
                  <div className="mt-8 space-y-8 animate-fadeIn">
                    <ScanResults results={scanResults} url={scannedUrl} />
                    {/* Add the subdomain scanner component for completed scans */}
                    <SubdomainScanner url={scannedUrl} />
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* History Panel */}
          <div className="col-span-12 xl:col-span-4">
            {/* Pass the ref to ScanHistory */}
            <ScanHistory ref={scanHistoryRef} />
          </div>
        </div>
      </div>
    </main>
  );
}
