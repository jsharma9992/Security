'use client';

import { useState, useEffect } from 'react';

interface Technology {
  name: string;
  version?: string;
  confidence: number;
  details?: string;
  icon_url?: string;
  category: string;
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
      <div className="mt-6 p-4 bg-gray-50 rounded-lg text-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="mt-2 text-gray-600">No technologies detected for {url}.</p>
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
    <div className="mt-6 space-y-6">
      <div className="p-4 bg-gray-50 rounded-lg">
        <p className="text-gray-700 mb-2">
          <span className="font-semibold">Scanned URL:</span> 
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline ml-2">
            {url} 
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline-block ml-1" viewBox="0 0 20 20" fill="currentColor">
              <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
              <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
            </svg>
          </a>
        </p>
        <p className="text-gray-700">
          <span className="font-semibold">Total Technologies Detected:</span> {totalTechs}
        </p>
      </div>

      {Object.entries(organizedTech).map(([category, techs]) => {
        if (!Array.isArray(techs) || techs.length === 0) {
          return null;
        }
        
        return (
          <div key={category} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div 
              className="p-4 bg-gray-50 border-b border-gray-200 cursor-pointer hover:bg-gray-100"
              onClick={() => toggleCategory(category)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryClass(category)}`}>
                    {category}
                  </span>
                  <span className="text-sm text-gray-600">
                    {techs.length} {techs.length === 1 ? 'technology' : 'technologies'}
                  </span>
                </div>
                <button className="p-1.5 rounded-lg bg-gray-200 text-gray-600 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform duration-200 ${expandedCategories[category] ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>

            {(expandedCategories[category] !== false) && (
              <div className="p-4 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {techs.map((tech, index) => (
                    <div key={`${tech.name}-${index}`} className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        {tech.icon_url && (
                          <img src={tech.icon_url} alt={tech.name} className="h-8 w-8" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-gray-800 font-medium text-sm">
                          {tech.name}
                          {tech.version && <span className="ml-1 text-xs text-gray-500">({tech.version})</span>}
                        </h4>
                        {tech.confidence < 100 && (
                          <p className="text-xs text-gray-500">Confidence: {tech.confidence}%</p>
                        )}
                        {tech.details && <p className="text-gray-600 text-sm">{tech.details}</p>}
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
  if (lowerCategory.includes('ad') || lowerCategory.includes('advertising')) return 'bg-amber-100 text-amber-800';
  if (lowerCategory.includes('marketing')) return 'bg-lime-100 text-lime-800';
  if (lowerCategory.includes('audience')) return 'bg-teal-100 text-teal-800';
  if (lowerCategory.includes('video')) return 'bg-rose-100 text-rose-800';
  if (lowerCategory.includes('search')) return 'bg-cyan-100 text-cyan-800';
  
  return 'bg-gray-100 text-gray-800';
}