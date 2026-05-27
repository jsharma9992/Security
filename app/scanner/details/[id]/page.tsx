'use client';

import { useState, useEffect, use } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/app/components/Navbar';

interface Technology {
  name: string;
  version?: string;
  confidence: number;
  details?: string;
  icon_url?: string;
  vulnerabilities?: CVEFinding[];
}

interface CVEFinding {
  id: string;
  summary: string;
  severity: string;
  score?: number;
  published: string;
  updated: string;
  url: string;
  references: string[];
}

interface ScanDetails {
  url: string;
  scan_date: string;
  results: {
    [category: string]: Technology[];
  };
}

export default function ScanDetailsPage({ params }: { params: { id: string } }) {
  const unwrappedParams = use(params);
  const scanId = unwrappedParams.id;
  
  const { data: session, status } = useSession();
  const router = useRouter();
  const [scanDetails, setScanDetails] = useState<ScanDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
      return;
    }
    
    if (status === 'authenticated') {
      fetchScanDetails();
    }
  }, [status, scanId]);
  
  const fetchScanDetails = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`/api/scanner/${scanId}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Scan not found');
        } else {
          throw new Error('Failed to fetch scan details');
        }
      }
      
      const data = await response.json();
      setScanDetails(data);
      
    } catch (error: any) {
      setError(error.message);
      console.error('Error fetching scan details:', error);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-800">Scan Details</h1>
            <button
              onClick={() => router.back()}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
          
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          )}
          
          {error && (
            <div className="p-6 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h2 className="mt-4 text-xl font-semibold text-gray-800">{error}</h2>
              <p className="mt-2 text-gray-600">
                The scan you're looking for might have been deleted or you don't have permission to view it.
              </p>
            </div>
          )}
          
          {!loading && !error && scanDetails && (
            <div>
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="mb-2">
                  <span className="font-semibold text-gray-700">URL: </span>
                  <a href={scanDetails.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    {scanDetails.url}
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline-block ml-1" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                      <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
                    </svg>
                  </a>
                </div>
                <div>
                  <span className="font-semibold text-gray-700">Scan Date: </span>
                  <span className="text-gray-600">{new Date(scanDetails.scan_date).toLocaleString()}</span>
                </div>
              </div>
              
              {Object.keys(scanDetails.results).length === 0 ? (
                <div className="p-6 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="mt-4 text-gray-600">No technologies detected for this website.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(scanDetails.results).map(([category, techs]) => (
                    <div key={category} className="bg-white rounded-lg border border-gray-200 p-4">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryClass(category)} mr-2`}>
                          {category}
                        </span>
                        <span className="text-gray-600 text-sm font-normal">
                          ({techs.length} {techs.length === 1 ? 'technology' : 'technologies'})
                        </span>
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {techs.map((tech, index) => (
                          <div key={`${tech.name}-${index}`} className="flex items-start p-3 bg-gray-50 rounded-lg">
                            <div className="flex-shrink-0 mr-3">
                              <img src={tech.icon_url} alt={tech.name} className="h-8 w-8" />
                            </div>
                            <div>
                              <h4 className="text-gray-800 font-medium">
                                {tech.name}
                                {tech.version && <span className="ml-1 text-xs text-gray-500">({tech.version})</span>}
                              </h4>
                              {tech.confidence && (
                                <div className="mt-1 flex items-center">
                                  <span className="text-xs text-gray-500 mr-2">Confidence:</span>
                                  <div className="h-1.5 w-16 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className="h-1.5 bg-blue-600 rounded-full" 
                                      style={{ width: `${tech.confidence}%` }}
                                    ></div>
                                  </div>
                                  <span className="ml-2 text-xs text-gray-500">{tech.confidence}%</span>
                                </div>
                              )}
                              {tech.details && <p className="text-sm text-gray-600 mt-2">{tech.details}</p>}
                              {tech.vulnerabilities && tech.vulnerabilities.length > 0 && (
                                <div className="mt-3 space-y-2">
                                  {tech.vulnerabilities.slice(0, 3).map((vulnerability) => (
                                    <a
                                      key={vulnerability.id}
                                      href={vulnerability.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-gray-700 hover:border-orange-300 hover:bg-orange-100 transition-colors"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-orange-700">{vulnerability.id}</span>
                                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] uppercase tracking-wide text-gray-600 border border-orange-100">
                                          {vulnerability.severity}
                                        </span>
                                      </div>
                                      {vulnerability.score !== undefined && (
                                        <p className="mt-1 text-[10px] text-gray-500">CVSS {vulnerability.score}</p>
                                      )}
                                      {vulnerability.summary && (
                                        <p className="mt-1 text-[11px] leading-relaxed text-gray-600 line-clamp-3">{vulnerability.summary}</p>
                                      )}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
  
  function getCategoryClass(category: string): string {
    const lowerCategory = category.toLowerCase();

    if (lowerCategory.includes('cms')) return 'bg-blue-100 text-blue-800';
    if (lowerCategory.includes('analytics')) return 'bg-purple-100 text-purple-800';
    if (lowerCategory.includes('javascript')) return 'bg-yellow-100 text-yellow-800';
    if (lowerCategory.includes('server')) return 'bg-green-100 text-green-800';
    if (lowerCategory.includes('database')) return 'bg-red-100 text-red-800';
    if (lowerCategory.includes('cdn')) return 'bg-indigo-100 text-indigo-800';
    if (lowerCategory.includes('framework')) return 'bg-pink-100 text-pink-800';
    if (lowerCategory.includes('ecommerce')) return 'bg-orange-100 text-orange-800';

    return 'bg-gray-100 text-gray-800';
  }
}
