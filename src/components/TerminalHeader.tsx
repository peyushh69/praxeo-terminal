import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import type { TopTab } from '../types';

interface TerminalHeaderProps {
  currentTab: TopTab;
  onTabChange: (tab: TopTab) => void;
  commandValue?: string;
  onCommandChange?: (val: string) => void;
  onCommandSubmit?: (cmd: string) => void;
  onRefresh: () => void;
  loading?: boolean;
  onOpenSettings?: () => void;
}

const NAV_TABS: { id: TopTab; label: string }[] = [
  { id: 'HUB', label: 'Markets' },
  { id: 'SCREENER', label: 'Screener' },
  { id: 'BREADTH', label: 'Breadth' },
  { id: 'ROTATION', label: 'Rotation' },
  { id: 'SCATTER', label: 'Scatter' },
  { id: 'NEWS', label: 'News' },
];

export const TerminalHeader: React.FC<TerminalHeaderProps> = ({
  currentTab,
  onTabChange,
  onRefresh,
  loading = false,
}) => {
  const [istTime, setIstTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const formatted = new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      });
      setIstTime(`${formatted} IST`);
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-12 bg-[#09090b] border-b border-[#1f1f24] px-4 sm:px-6 flex items-center justify-between gap-4 select-none shrink-0 z-30">
      {/* Left: Bloomberg-Style Wordmark & Clean Editorial Navigation */}
      <div className="flex items-center gap-6 sm:gap-9 min-w-0 h-full">
        <button
          onClick={() => onTabChange('HUB')}
          className="flex items-center cursor-pointer shrink-0 focus:outline-none group"
        >
          <span className="font-bloomberg-wordmark text-white text-[20px] sm:text-[22px] group-hover:text-[#f4f4f5] transition-colors">
            AtTheMoney
          </span>
        </button>

        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none h-full">
          {NAV_TABS.map((tab) => {
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative h-full px-2.5 sm:px-3 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-[#8e8e98] hover:text-[#e4e4e7]'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#ff3b00]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right: Quiet Clock & Refresh */}
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs font-mono text-[#71717a] hidden sm:inline">
          {istTime}
        </span>
        <button
          onClick={onRefresh}
          title="Refresh market data"
          className="p-1.5 text-[#71717a] hover:text-white transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#ff3b00]' : ''}`} />
        </button>
      </div>
    </header>
  );
};
