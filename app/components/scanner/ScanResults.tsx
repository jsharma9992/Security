'use client';

import { useState, useEffect } from 'react';

interface Technology {
  name: string;
  version?: string;
  confidence: number;
  details?: string;
  icon_url?: string;
  category: string;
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

interface ScanResultsProps {
  results: {
    scanId: string;
    technologies: Technology[] | { [category: string]: Technology[] };
    url?: string;
  };
  url: string;
}

export default function ScanResults({ results, url }: ScanResultsProps) {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [organizedTech, setOrganizedTech] = useState<{ [category: string]: Technology[] }>({});

  useEffect(() => {
    if (!results || !results.technologies) return;
    
    if (Array.isArray(results.technologies)) {
      const techByCategory: { [category: string]: Technology[] } = {};
      
      results.technologies.forEach(tech => {
        if (!techByCategory[tech.category]) {
          techByCategory[tech.category] = [];
        }
        techByCategory[tech.category].push(tech);
      });
      
      setOrganizedTech(techByCategory);
    } else {
      setOrganizedTech(results.technologies);
    }
  }, [results]);

  if (!results || (!results.technologies || (Array.isArray(results.technologies) && results.technologies.length === 0)) || 
      Object.keys(organizedTech).length === 0) {
    return (
      <div className="mt-6 p-6 glass-card text-center animate-fadeIn">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-[#555570]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="mt-3 text-[#8888A0]">No technologies detected for {url}.</p>
      </div>
    );
  }

  let totalTechs = 0;
  for (const category in organizedTech) {
    if (Array.isArray(organizedTech[category])) {
      totalTechs += organizedTech[category].length;
    }
  }

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  return (
    <div className="mt-6 space-y-4 animate-slideUp">
      {/* Summary bar */}
      <div className="p-4 glass-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[#F0F0F5] text-sm">
            <span className="font-semibold text-[#8888A0]">Scanned:</span>{' '}
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-[#F5921B] hover:underline transition-colors">
              {url}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 inline-block ml-1" viewBox="0 0 20 20" fill="currentColor">
                <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
              </svg>
            </a>
          </p>
        </div>
        <div className="badge badge-orange">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
          </svg>
          {totalTechs} technologies detected
        </div>
      </div>

      {/* Category cards */}
      {Object.entries(organizedTech).map(([category, techs]) => {
        if (!Array.isArray(techs) || techs.length === 0) {
          return null;
        }
        
        return (
          <div key={category} className="glass-card overflow-hidden">
            <div 
              className="p-4 cursor-pointer hover:bg-[rgba(255,255,255,0.03)] transition-colors duration-200"
              onClick={() => toggleCategory(category)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`badge ${getCategoryBadge(category)}`}>
                    {category}
                  </span>
                  <span className="text-sm text-[#8888A0]">
                    {techs.length} {techs.length === 1 ? 'technology' : 'technologies'}
                  </span>
                </div>
                <button className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.05)] text-[#8888A0] hover:text-[#F0F0F5] transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform duration-300 ${expandedCategories[category] ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>

            {(expandedCategories[category] !== false) && (
              <div className="px-4 pb-4 animate-fadeIn">
                <hr className="divider mb-4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {techs.map((tech, index) => (
                    <div key={`${tech.name}-${index}`} className="flex items-start gap-3 p-3 rounded-xl bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(245,146,27,0.05)] transition-colors duration-200">
                      <div className="flex-shrink-0 mt-0.5">
                        {tech.icon_url ? (
                          <img src={tech.icon_url} alt={tech.name} className="h-7 w-7 rounded" />
                        ) : (
                          <div className="h-7 w-7 rounded bg-[rgba(245,146,27,0.1)] flex items-center justify-center">
                            <span className="text-xs font-bold text-[#F5921B]">{tech.name.charAt(0)}</span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-medium text-[#F0F0F5] truncate">
                          {tech.name}
                          {tech.version && <span className="ml-1.5 text-xs text-[#8888A0]">v{tech.version}</span>}
                        </h4>
                        {tech.confidence < 100 && (
                          <div className="flex items-center gap-2 mt-1">
                            <div className="h-1 w-12 bg-[rgba(255,255,255,0.06)] rounded-full overflow-hidden">
                              <div className="h-full bg-[#F5921B] rounded-full" style={{ width: `${tech.confidence}%` }} />
                            </div>
                            <span className="text-xs text-[#555570]">{tech.confidence}%</span>
                          </div>
                        )}
                        {tech.details && <p className="text-xs text-[#8888A0] mt-1 truncate">{tech.details}</p>}
                        {tech.vulnerabilities && tech.vulnerabilities.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            {tech.vulnerabilities.slice(0, 3).map((vulnerability) => (
                              <a
                                key={vulnerability.id}
                                href={vulnerability.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block rounded-lg border border-[rgba(245,146,27,0.12)] bg-[rgba(245,146,27,0.06)] px-2.5 py-2 text-xs text-[#F0F0F5] hover:border-[rgba(245,146,27,0.28)] hover:bg-[rgba(245,146,27,0.1)] transition-colors"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-[#F5921B]">{vulnerability.id}</span>
                                  <span className="shrink-0 rounded-full bg-[rgba(255,255,255,0.05)] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[#C7CBD6]">
                                    {vulnerability.severity}
                                  </span>
                                </div>
                                {vulnerability.score !== undefined && (
                                  <p className="mt-1 text-[10px] text-[#8888A0]">CVSS {vulnerability.score}</p>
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
            )}
          </div>
        );
      })}
    </div>
  );
}

function getCategoryBadge(category: string): string {
  const lowerCategory = category.toLowerCase();
  
  if (lowerCategory.includes('cms')) return 'badge-blue';
  if (lowerCategory.includes('analytics')) return 'badge-purple';
  if (lowerCategory.includes('javascript')) return 'badge-yellow';
  if (lowerCategory.includes('server')) return 'badge-green';
  if (lowerCategory.includes('database')) return 'badge-red';
  if (lowerCategory.includes('cdn')) return 'badge-indigo';
  if (lowerCategory.includes('framework')) return 'badge-pink';
  if (lowerCategory.includes('ecommerce')) return 'badge-orange';
  if (lowerCategory.includes('ad') || lowerCategory.includes('advertising')) return 'badge-yellow';
  if (lowerCategory.includes('marketing')) return 'badge-green';
  if (lowerCategory.includes('audience')) return 'badge-cyan';
  if (lowerCategory.includes('video')) return 'badge-pink';
  if (lowerCategory.includes('search')) return 'badge-cyan';
  
  return 'badge-gray';
}