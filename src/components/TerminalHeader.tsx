import React, { useState, useEffect } from 'react';
import { TopTab } from '../types';
import { Clock, RefreshCw, Settings } from 'lucide-react';

interface TerminalHeaderProps {
  currentTab: TopTab;
  onTabChange: (tab: TopTab) => void;
  commandValue: string;
  onCommandChange: (val: string) => void;
  onCommandSubmit: (cmd: string) => void;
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

  const tabs: { id: TopTab; label: string }[] = [
    { id: 'HUB', label: 'HUB' },
    { id: 'BREADTH', label: 'BREADTH' },
    { id: 'ROTATION', label: 'ROTATION' },
    { id: 'SCATTER', label: 'SCATTER' },
    { id: 'NEWS', label: 'NEWS' },
  ];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && commandValue.trim()) {
      onCommandSubmit(commandValue.trim());
    }
  };

  return (
    <header className="bg-[#000000] border-b border-[#333333] flex justify-between items-center w-full px-2 sm:px-3 h-8 shrink-0 select-none z-30 font-mono">
      {/* Brand & Command Line Input */}
      <div className="flex items-center space-x-2 sm:space-x-4">
        <span 
          onClick={() => onTabChange('HUB')}
          className="font-bold text-[13px] sm:text-[14px] text-[#ffb800] tracking-tight flex items-center cursor-pointer hover:opacity-90"
        >
          &gt; PREXIOS // v4.0
        </span>

        {/* Command / Index Box */}
        <div className="flex items-center border border-[#ffb800] px-1.5 h-6 bg-[#000000]">
          <span className="text-[#ffb800] mr-1 font-bold text-xs">&gt;</span>
          <input
            type="text"
            value={commandValue}
            onChange={(e) => onCommandChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="CMD / INDEX (e.g. BREADTH, AUTO)"
            className="bg-transparent border-none text-[#ffb800] font-mono text-[10px] sm:text-[11px] focus:outline-none p-0 w-32 sm:w-56 placeholder-[#ffb800]/50 tracking-wider uppercase"
          />
        </div>
      </div>

      {/* Top Navigation Tabs */}
      <nav className="flex h-full items-center">
        {tabs.map(({ id, label }) => {
          const isActive = currentTab === id;
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={`h-full px-2.5 sm:px-3.5 flex items-center text-[11px] sm:text-[12px] font-mono transition-colors border-b-2 cursor-pointer ${
                isActive
                  ? 'text-[#ffb800] font-bold border-[#ffb800] bg-[#1a1a1a]/40'
                  : 'text-[#808080] border-transparent hover:text-[#e3e2e2] hover:bg-[#1a1a1a]/20'
              }`}
            >
              [{label}]
            </button>
          );
        })}
      </nav>

      {/* Header Right Utility Icons */}
      <div className="flex items-center space-x-2 text-[#ffb800]">
        <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0a0a0a] border border-[#333333] text-[10px] text-[#00ff00]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00ff00] animate-pulse" />
          NSE LIVE
        </span>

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
