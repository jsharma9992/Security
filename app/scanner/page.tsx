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
    <main>
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* Main Scanner Area */}
          <div className="col-span-12 xl:col-span-8">
            <div className="bg-white rounded-xl shadow-md transition-all hover:shadow-lg mb-6">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Technology Stack Detector</h2>
                <p className="mt-1 text-gray-600">
                  Analyze and detect technologies used in any website to find bugs at{' '}
                  <a href="https://cve.mitre.org/" className="text-blue-600 hover:underline">OFFICIAL CVE</a>
                </p>
              </div>

              <div className="p-6">
                <ScanForm 
                  onScan={handleScan} 
                  disabled={scanning} 
                  onScanComplete={refreshScanHistory} 
                />
                
                {scanning && (
                  <ScanProgress progress={progress} />
                )}
                
                {!scanning && scanResults && (
                  <>
                    <ScanResults results={scanResults} url={scannedUrl} />
                    {/* Add the subdomain scanner component for completed scans */}
                    <SubdomainScanner url={scannedUrl} />
                  </>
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
