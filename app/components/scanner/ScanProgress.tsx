'use client';

interface ScanProgressProps {
  progress: number;
}

export default function ScanProgress({ progress }: ScanProgressProps) {
  return (
    <div className="mb-6 animate-fadeIn">
      <div className="flex justify-between mb-3">
        <span className="text-sm font-medium text-[#F0F0F5] flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-[#F5921B] animate-pulse" />
          Scanning in progress...
        </span>
        <span className="text-sm font-semibold gradient-text">{progress}%</span>
      </div>
      <div className="h-2 bg-[rgba(255,255,255,0.06)] rounded-full overflow-hidden relative">
        {/* Shimmer overlay */}
        <div className="absolute inset-0 animate-shimmer rounded-full" />
        {/* Progress bar */}
        <div 
          className="h-full rounded-full transition-all duration-500 ease-out relative"
          style={{ 
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #F5921B, #FF6B35, #F5921B)'
          }}
        >
          {/* Glow at the tip */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#F5921B] blur-md" />
        </div>
      </div>
      <p className="text-xs text-[#555570] mt-2 text-center">
        Analyzing technologies, frameworks, and security headers...
      </p>
    </div>
  );
}