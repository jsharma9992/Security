'use client';

import { useState, useEffect, forwardRef, useImperativeHandle, ForwardedRef } from 'react';
import { useSession } from 'next-auth/react';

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
    // window.open(`/scanner/details/${id}`, '_blank');
    window.location.href = `/scanner/details/${id}`;
  };
  
  const toggleExpand = (id: string) => {
    setExpandedScans(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };
  
  return (
    <div className="bg-white rounded-xl shadow-md transition-all hover:shadow-lg">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">Recent Scans</h3>
          <button 
            onClick={() => fetchHistory(1)}
            className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
            aria-label="Refresh scan history"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>

      {loading && (
        <div className="p-8 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-sm text-gray-500">Loading history...</p>
        </div>
      )}

      {!loading && scans.length === 0 && (
        <div className="p-8 text-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="mt-2 text-sm text-gray-500">No scan history yet</p>
        </div>
      )}

      {!loading && scans.length > 0 && (
        <div className="divide-y divide-gray-200 max-h-[calc(100vh-20rem)] overflow-y-auto">
          {scans.map(scan => (
            <div key={scan.id} className="transition-all duration-200">
              <div 
                className="p-4 hover:bg-gray-50 cursor-pointer transition-colors duration-200"
                onClick={() => toggleExpand(scan.id)}
              >
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                    <a 
                      href={scan.url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-blue-600 hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                      </svg>
                    </a>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{scan.url}</p>
                      <p className="text-sm text-gray-500 truncate">{new Date(scan.scanDate).toLocaleString()}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {scan.categories.slice(0, 3).map((category, idx) => (
                          <span 
                            key={idx} 
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getCategoryClass(category)}`}
                          >
                            {category}
                          </span>
                        ))}
                        {scan.categories.length > 3 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            +{scan.categories.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      scan.tech_count > 0 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {scan.tech_count} technologies
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 ml-4" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(scan.id);
                      }}
                      className="p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                      title="View Details"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                      </svg>
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteScan(scan.id);
                      }}
                      className="p-1.5 rounded-full bg-red-100 hover:bg-red-200 text-red-600 transition-colors"
                      title="Delete Scan"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {expandedScans[scan.id] && scan.technologies && (
                <div className="bg-gray-50 p-4 border-t border-gray-200 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(scan.technologies).map(([category, techs]) => (
                      <div key={category} className="bg-white rounded-lg shadow-sm p-3 border border-gray-200">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getCategoryClass(category)}`}>
                            {category}
                          </span>
                          <span className="text-xs text-gray-500">
                            {techs.length} {techs.length === 1 ? 'technology' : 'technologies'}
                          </span>
                        </div>
                        <ul className="space-y-2">
                          {techs.map((tech, index) => (
                            <li key={index} className="flex items-start space-x-2">
                              {tech.icon_url && (
                                <img src={tech.icon_url} alt={tech.name} className="h-5 w-5 mt-0.5" />
                              )}
                              <div>
                                <span className="text-sm font-medium text-gray-800">
                                  {tech.name}
                                  {tech.version && (
                                    <span className="ml-1 text-xs text-gray-500">v{tech.version}</span>
                                  )}
                                </span>
                                {tech.confidence < 100 && (
                                  <span className="ml-1 text-xs text-gray-500">
                                    ({tech.confidence}%)
                                  </span>
                                )}
                              </div>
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
        <div className="p-4 border-t border-gray-200">
          <div className="flex justify-center items-center gap-2">
            <button
              onClick={() => fetchHistory(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous page"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => fetchHistory(page)}
                className={`px-3 py-1 rounded-lg ${
                  currentPage === page
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                } transition-colors`}
              >
                {page}
              </button>
            ))}
            
            <button
              onClick={() => fetchHistory(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Next page"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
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