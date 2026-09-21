import React from 'react';
import { 
  Terminal, 
  Eye, 
  Compass, 
  ScatterChart, 
  BarChart3, 
  Globe, 
  Bell, 
  Zap, 
  Inbox, 
  HelpCircle 
} from 'lucide-react';
import type { TopTab } from '../types';

interface TerminalSidebarProps {
  currentTab: TopTab;
  onTabChange: (tab: TopTab) => void;
  onOpenSettings?: () => void;
}

export const TerminalSidebar: React.FC<TerminalSidebarProps> = ({
  currentTab,
  onTabChange,
  onOpenSettings,
}) => {
  return (
    <aside className="w-11 sm:w-12 bg-[#000000] border-r border-[#222222] flex flex-col justify-between items-center py-2 shrink-0 select-none z-20 font-mono">
      {/* Top Icons */}
      <div className="flex flex-col items-center gap-1.5 w-full">
        
        {/* 1. Terminal Console (HUB) */}
        <button
          onClick={() => onTabChange('HUB')}
          title="Terminal Hub / Overview [HUB]"
          className={`relative w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
            currentTab === 'HUB'
              ? 'bg-[#ffb800] text-black font-bold'
              : 'text-[#808080] hover:text-white hover:bg-[#151515]'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#00ff00]" />
        </button>

        {/* 2. Eye / Market Breadth (BREADTH) */}
        <button
          onClick={() => onTabChange('BREADTH')}
          title="Market Breadth Matrix [BREADTH]"
          className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
            currentTab === 'BREADTH'
              ? 'bg-[#ffb800] text-black font-bold'
              : 'text-[#808080] hover:text-white hover:bg-[#151515]'
          }`}
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* 3. Compass / Rotation (ROTATION) */}
        <button
          onClick={() => onTabChange('ROTATION')}
          title="Sector Rotation Matrix (RRG) [ROTATION]"
          className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
            currentTab === 'ROTATION'
              ? 'bg-[#ffb800] text-black font-bold'
              : 'text-[#808080] hover:text-white hover:bg-[#151515]'
          }`}
        >
          <Compass className="w-4 h-4" />
        </button>

        {/* 4. Scatter Plot (SCATTER) */}
        <button
          onClick={() => onTabChange('SCATTER')}
          title="Cross-Sectional Return Scatter [SCATTER]"
          className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
            currentTab === 'SCATTER'
              ? 'bg-[#ffb800] text-black font-bold'
              : 'text-[#808080] hover:text-white hover:bg-[#151515]'
          }`}
        >
          <ScatterChart className="w-4 h-4" />
        </button>

        {/* 5. BarChart / News Terminal (NEWS - Golden Highlighted in screen.png) */}
        <button
          onClick={() => onTabChange('NEWS')}
          title="Financial Intelligence News Wire [NEWS]"
          className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
            currentTab === 'NEWS'
              ? 'bg-[#ffb800] text-black font-bold'
              : 'text-[#808080] hover:text-white hover:bg-[#151515]'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
        </button>

        {/* Divider */}
        <div className="w-6 h-[1px] bg-[#222222] my-1" />

        {/* 6. Globe */}
        <button
          onClick={() => onTabChange('HUB')}
          title="Global Markets Overview"
          className="w-8 h-8 flex items-center justify-center text-[#808080] hover:text-white hover:bg-[#151515] transition-colors cursor-pointer"
        >
          <Globe className="w-4 h-4" />
        </button>

        {/* 7. Bell */}
        <button
          onClick={() => onTabChange('NEWS')}
          title="Market Alerts"
          className="w-8 h-8 flex items-center justify-center text-[#808080] hover:text-white hover:bg-[#151515] transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
        </button>

        {/* 8. Bolt (Boxed Lightning in screen.png) */}
        <button
          onClick={() => onTabChange('BREADTH')}
          title="Momentum Scanner"
          className="w-8 h-8 flex items-center justify-center border border-[#333333] text-[#808080] hover:text-[#ffb800] hover:border-[#ffb800] transition-colors cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Icons */}
      <div className="flex flex-col items-center gap-2 w-full">
        <button
          onClick={() => onTabChange('NEWS')}
          title="Wire Ingestion"
          className="w-8 h-8 flex items-center justify-center text-[#808080] hover:text-white transition-colors cursor-pointer"
        >
          <Inbox className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenSettings}
          title="Terminal Specifications & Settings"
          className="w-8 h-8 flex items-center justify-center text-[#808080] hover:text-white transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
