'use client';

interface ScanProgressProps {
  progress: number;
}

export default function ScanProgress({ progress }: ScanProgressProps) {
  return (
    <div className="mb-6">
      <div className="flex justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">Scanning in progress...</span>
        <span className="text-sm font-medium text-blue-600">{progress}%</span>
      </div>
      <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className="h-2.5 rounded-full transition-all duration-500 bg-blue-600"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
}