import React from 'react';
import {
  Terminal,
  Eye,
  Compass,
  ScatterChart,
  Radar,
  BarChart3,
  Settings,
} from 'lucide-react';
import type { TopTab } from '../types';

interface TerminalSidebarProps {
  currentTab: TopTab;
  onTabChange: (tab: TopTab) => void;
  onOpenSettings?: () => void;
}

const SIDEBAR_MODULES: {
  id: TopTab;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'HUB',
    title: 'Home — Top Movers, Decliners & Penny Screener',
    icon: Terminal,
  },
  {
    id: 'BREADTH',
    title: 'Market Breadth & Moving Average Participation',
    icon: Eye,
  },
  {
    id: 'ROTATION',
    title: 'Relative Rotation Graph (RRG)',
    icon: Compass,
  },
  {
    id: 'SCATTER',
    title: 'Cross-Sectional Return Scatter',
    icon: ScatterChart,
  },
  {
    id: 'SCREENER',
    title: 'Quant Breakout & Momentum Screeners',
    icon: Radar,
  },
  {
    id: 'NEWS',
    title: 'Institutional News Wire',
    icon: BarChart3,
  },
];

export const TerminalSidebar: React.FC<TerminalSidebarProps> = ({
  currentTab,
  onTabChange,
  onOpenSettings,
}) => {
  return (
    <aside className="w-11 bg-[#050507] border-r border-[#222228] flex flex-col justify-between items-center py-2 shrink-0 select-none z-20 font-mono">
      {/* Primary Workspace Modules */}
      <div className="flex flex-col items-center gap-1 w-full">
        {SIDEBAR_MODULES.map((mod) => {
          const Icon = mod.icon;
          const isActive = currentTab === mod.id;
          return (
            <button
              key={mod.id}
              onClick={() => onTabChange(mod.id)}
              title={mod.title}
              className={`relative w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#ffb800] text-black font-bold'
                  : 'text-[#787882] hover:text-white hover:bg-[#121218]'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Bottom Configuration */}
      <div className="flex flex-col items-center w-full">
        <button
          onClick={onOpenSettings}
          title="Terminal Configuration"
          className="w-8 h-8 flex items-center justify-center text-[#787882] hover:text-white hover:bg-[#121218] transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
