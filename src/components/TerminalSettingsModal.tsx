import React from 'react';
import { X } from 'lucide-react';

interface TerminalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  refreshRate: number;
  onRefreshRateChange: (rate: number) => void;
}

export const TerminalSettingsModal: React.FC<TerminalSettingsModalProps> = ({
  isOpen,
  onClose,
  refreshRate,
  onRefreshRateChange,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none">
      <div className="bg-[#000000] border-2 border-[#ffb800] p-4 max-w-md w-full font-mono text-xs shadow-2xl">
        <div className="flex justify-between items-center border-b border-[#333333] pb-2 mb-4">
          <span className="text-[#ffb800] font-bold text-sm">&gt; TERMINAL_CONFIG</span>
          <button
            onClick={onClose}
            className="text-[#808080] hover:text-[#ffb800] p-1 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-[11px] text-[#e3e2e2]">
          <div>
            <label className="block text-[10px] text-[#808080] uppercase mb-1">
              DATA REFRESH RATE (SECONDS)
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 3, 5, 10].map((rate) => (
                <button
                  key={rate}
                  onClick={() => onRefreshRateChange(rate)}
                  className={`py-1.5 border font-bold uppercase transition-colors cursor-pointer ${
                    refreshRate === rate
                      ? 'border-[#ffb800] bg-[#ffb800] text-[#000000]'
                      : 'border-[#333333] text-[#808080] hover:border-[#ffb800] hover:text-[#ffb800]'
                  }`}
                >
                  {rate}S
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#1a1a1a]">
            <div className="text-[10px] text-[#808080] uppercase mb-1">OPERATOR CREDENTIALS</div>
            <div className="p-2 bg-[#0a0a0a] border border-[#333333] flex justify-between items-center">
              <span>OPERATOR_ID</span>
              <span className="text-[#ffb800] font-bold">9942-X</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#1a1a1a]">
            <div className="text-[10px] text-[#808080] uppercase mb-1">NETWORK GATEWAY</div>
            <div className="p-2 bg-[#0a0a0a] border border-[#333333] flex justify-between items-center">
              <span>PORT</span>
              <span className="text-[#00ffff] font-bold">3000 (TLS REVERSE PROXY)</span>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-[#333333] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#ffb800] hover:bg-[#ffdca1] text-[#000000] font-bold text-[10px] uppercase transition-colors"
          >
            SAVE &amp; APPLY
          </button>
        </div>
      </div>
    </div>
  );
};
