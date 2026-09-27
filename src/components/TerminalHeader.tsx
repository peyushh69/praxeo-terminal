import React, { useState, useEffect } from 'react';
import { TopTab } from '../types';
import { Clock, RefreshCw, Settings } from 'lucide-react';

interface TerminalHeaderProps {
  currentTab?: TopTab;
  onTabChange?: (tab: TopTab) => void;
  commandValue?: string;
  onCommandChange?: (val: string) => void;
  onCommandSubmit?: (cmd: string) => void;
  onRefresh?: () => void;
  loading?: boolean;
  onOpenSettings?: () => void;
}

export const TerminalHeader: React.FC<TerminalHeaderProps> = ({
  currentTab,
  onTabChange,
  commandValue,
  onCommandChange,
  onCommandSubmit,
  onRefresh,
  loading,
  onOpenSettings,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setCurrentTime(
        d.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-[#000000] border-b border-[#333333] flex justify-between items-center w-full px-2 sm:px-3 h-8 shrink-0 select-none z-30 font-mono">
      {/* Brand */}
      <div className="flex items-center space-x-2 sm:space-x-4">
        <span 
          onClick={() => onTabChange?.('HUB')}
          className="font-bold text-[13px] sm:text-[14px] text-[#ffb800] tracking-tight flex items-center cursor-pointer hover:opacity-90"
        >
          &gt; PREXIOS // v4.0
        </span>
      </div>

      {/* Header Right Utility Icons */}
      <div className="flex items-center space-x-2 text-[#ffb800]">
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#ffb800]">
          <Clock className="w-3.5 h-3.5 opacity-80" />
          {currentTime || '--:--:--'} IST
        </span>

        {onRefresh && (
          <button
            onClick={onRefresh}
            title="Refresh Data"
            disabled={loading}
            className="p-1 hover:bg-[#1a1a1a] transition-colors cursor-pointer text-[#ffb800] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}

        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            title="Terminal Settings"
            className="p-1 hover:bg-[#1a1a1a] transition-colors cursor-pointer text-[#ffb800]"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
};
