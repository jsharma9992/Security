'use client';

import { useState, useEffect, forwardRef, useImperativeHandle, ForwardedRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface ScanHistoryItem {
  id: string;
  url: string;
  scanDate: string;
  status: string;
  tech_count: number;
  categories: string[];
  technologies?: {
    [category: string]: {
      name: string;
      version?: string;
      confidence: number;
      details?: string;
      icon_url?: string;
    }[];
  };
}

// Define the ref interface
interface ScanHistoryRefHandle {
  refreshHistory: () => void;
}

// Use explicit typing for the forwardRef
const ScanHistory = forwardRef<ScanHistoryRefHandle, {}>(function ScanHistory(
  props, 
  ref: ForwardedRef<ScanHistoryRefHandle>
) {
  const { data: session } = useSession();
  const router = useRouter();
  const [scans, setScans] = useState<ScanHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedScans, setExpandedScans] = useState<Record<string, boolean>>({});
  
  const fetchHistory = async (page = 1) => {
    setLoading(true);
    
    try {
      const response = await fetch(`/api/scanner/history?page=${page}&includeTech=true`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch scan history');
      }
      
      const data = await response.json();
      setScans(data.scans);
      setTotalPages(data.pages);
      setCurrentPage(data.currentPage);
      
    } catch (error) {
      console.error('Error fetching scan history:', error);
    } finally {
      setLoading(false);
    }
  };

  // Expose the fetchHistory method through the ref
  useImperativeHandle(ref, () => ({
    refreshHistory: () => fetchHistory(currentPage)
  }));
  
  useEffect(() => {
    if (session) {
      fetchHistory();
    }
  }, [session]);
  
  const handleDeleteScan = async (id: string) => {
    if (!confirm('Are you sure you want to delete this scan?')) {
      return;
    }
    
    try {
      const response = await fetch(`/api/scanner/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete scan');
      }
      
      // Refresh the history
      fetchHistory(currentPage);
      
    } catch (error) {
      console.error('Error deleting scan:', error);
      alert('Failed to delete scan');
    }
  };
  
  const handleViewDetails = (id: string) => {
    router.push(`/scanner/details/${id}`);
  };
  
  const toggleExpand = (id: string) => {
    setExpandedScans(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };
  
  return (
    <div className="glass-card overflow-hidden transition-all duration-300 relative">
      <div className="absolute -right-12 -top-12 w-32 h-32 rounded-full bg-[var(--color-primary-glow)] filter blur-2xl pointer-events-none"></div>
      
      <div className="p-5 border-b border-[var(--color-border)] relative">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-[var(--color-text-primary)] tracking-tight">
            Recent Scans
          </h3>
          <button 
            onClick={() => fetchHistory(1)}
            className="p-2 rounded-lg bg-[rgba(255,255,255,0.04)] border border-[var(--color-border)] text-[var(--color-primary-light)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary-glow)] transition-all duration-200"
            aria-label="Refresh scan history"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>

      {loading && (
        <div className="p-8 text-center flex flex-col items-center justify-center">
          <div className="spinner spinner-sm mb-3"></div>
          <p className="text-sm text-[var(--color-text-secondary)]">Loading history...</p>
        </div>
      )}

      {!loading && scans.length === 0 && (
        <div className="p-8 text-center flex flex-col items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-[var(--color-text-muted)] mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-[var(--color-text-secondary)]">No scan history yet</p>
        </div>
      )}

      {!loading && scans.length > 0 && (
        <div className="divide-y divide-[var(--color-border)] max-h-[calc(100vh-22rem)] overflow-y-auto">
          {scans.map(scan => (
            <div key={scan.id} className="transition-all duration-200">
              <div 
                className="p-4 hover:bg-[rgba(255,255,255,0.02)] cursor-pointer transition-colors duration-200"
                onClick={() => toggleExpand(scan.id)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start space-x-3 min-w-0 flex-1">
                    <a 
                      href={scan.url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-[var(--color-primary-light)] hover:text-[var(--color-primary)] transition-colors mt-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                      </svg>
                    </a>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--color-text-primary)] truncate hover:text-[var(--color-primary-light)] transition-colors">{scan.url}</p>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{new Date(scan.scanDate).toLocaleString()}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {scan.categories.slice(0, 2).map((category, idx) => (
                          <span 
                            key={idx} 
                            className={`badge ${getCategoryClass(category)}`}
                          >
                            {category}
                          </span>
                        ))}
                        {scan.categories.length > 2 && (
                          <span className="badge badge-gray">
                            +{scan.categories.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className={`badge font-semibold ${
                      scan.tech_count > 0 
                        ? 'badge-orange animate-pulse-glow' 
                        : 'badge-gray'
                    }`}>
                      {scan.tech_count} Tech
                    </span>
                    
                    <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(scan.id);
                        }}
                        className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.04)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-white hover:border-[var(--color-primary-glow)] transition-all"
                        title="View Details"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                          <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteScan(scan.id);
                        }}
                        className="p-1.5 rounded-lg bg-[rgba(239,68,68,0.05)] border border-[rgba(239,68,68,0.1)] text-[var(--color-danger)] hover:bg-[rgba(239,68,68,0.15)] hover:border-[rgba(239,68,68,0.3)] transition-all"
                        title="Delete Scan"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {expandedScans[scan.id] && scan.technologies && (
                <div className="bg-[rgba(0,0,0,0.2)] p-4 border-t border-[var(--color-border)] animate-fadeIn">
                  <div className="grid grid-cols-1 gap-3">
                    {Object.entries(scan.technologies).map(([category, techs]) => (
                      <div key={category} className="bg-[rgba(255,255,255,0.02)] rounded-xl p-3 border border-[var(--color-border)]">
                        <div className="flex items-center justify-between mb-2">
                          <span className={`badge ${getCategoryClass(category)}`}>
                            {category}
                          </span>
                          <span className="text-[10px] text-[var(--color-text-secondary)] font-medium">
                            {techs.length} {techs.length === 1 ? 'tech' : 'techs'}
                          </span>
                        </div>
                        <ul className="space-y-1.5">
                          {techs.map((tech, index) => (
                            <li key={index} className="flex items-center justify-between text-xs">
                              <div className="flex items-center space-x-2 min-w-0">
                                {tech.icon_url ? (
                                  <img src={tech.icon_url} alt="" className="h-4 w-4 shrink-0 rounded bg-white p-0.5" />
                                ) : (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] shrink-0"></span>
                                )}
                                <span className="font-semibold text-[var(--color-text-primary)] truncate">
                                  {tech.name}
                                </span>
                                {tech.version && (
                                  <span className="text-[var(--color-text-muted)] font-mono shrink-0">v{tech.version}</span>
                                )}
                              </div>
                              {tech.confidence < 100 && (
                                <span className="text-[var(--color-text-muted)] text-[10px] font-medium bg-[rgba(255,255,255,0.03)] px-1.5 py-0.5 rounded border border-[var(--color-border)] shrink-0">
                                  {tech.confidence}%
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="p-4 border-t border-[var(--color-border)] relative">
          <div className="flex justify-center items-center gap-1.5">
            <button
              onClick={() => fetchHistory(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.04)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              aria-label="Previous page"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => fetchHistory(page)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  currentPage === page
                    ? 'bg-[var(--color-primary)] text-white shadow-[0_0_12px_rgba(245,146,27,0.3)]'
                    : 'bg-[rgba(255,255,255,0.04)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-white'
                }`}
              >
                {page}
              </button>
            ))}
            
            <button
              onClick={() => fetchHistory(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.04)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              aria-label="Next page"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default ScanHistory;

function getCategoryClass(category: string): string {
  const lowerCategory = category.toLowerCase();
  
  if (lowerCategory.includes('cms')) return 'badge-blue';
  if (lowerCategory.includes('analytics')) return 'badge-purple';
  if (lowerCategory.includes('javascript')) return 'badge-yellow';
  if (lowerCategory.includes('server')) return 'badge-green';
  if (lowerCategory.includes('database')) return 'badge-red';
  if (lowerCategory.includes('cdn')) return 'badge-indigo';
  if (lowerCategory.includes('framework')) return 'badge-pink';
  if (lowerCategory.includes('ecommerce')) return 'badge-orange';
  
  return 'badge-cyan';
}