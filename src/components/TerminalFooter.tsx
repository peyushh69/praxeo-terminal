import React, { useState } from 'react';

interface TerminalFooterProps {
  currentIndexName?: string;
  totalStocks?: number;
}

export const TerminalFooter: React.FC<TerminalFooterProps> = ({
  currentIndexName = 'NIFTY 50',
  totalStocks = 50,
}) => {
  const [modalContent, setModalContent] = useState<string | null>(null);

  return (
    <>
      <footer className="h-7 bg-[#000000] border-t border-[#333333] flex items-center justify-between px-3 sm:px-4 font-mono text-[10px] sm:text-[11px] text-[#00ffff] select-none shrink-0 z-20">
        <div className="flex items-center space-x-2 sm:space-x-3">
          <div className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-[#00ff00] rounded-full animate-pulse" />
            <span className="text-[#00ff00] font-bold">PRAXIS_ENGINE_ONLINE</span>
          </div>
          <span className="text-[#333333] hidden sm:inline">|</span>
          <span className="text-[#808080] hidden sm:inline">FEED: NSE_REALTIME</span>
          <span className="text-[#333333] hidden md:inline">|</span>
          <span className="text-[#ffb800] hidden md:inline">ACTIVE: {currentIndexName} ({totalStocks} STOCKS)</span>
        </div>

        <div className="flex items-center space-x-4 text-[#808080] text-[10px]">
          <span className="hidden sm:inline text-[#00ffff]">LATENCY: 14ms</span>
          <button
            onClick={() => setModalContent('QUANTITATIVE ENGINE SPECIFICATION\n\n- Benchmark: National Stock Exchange of India (NSE)\n- Calculation Model: Exponential Moving Averages (EMA 9, 20, 50, 100, 200)\n- Relative Rotation Graph (RRG): JdK RS-Ratio vs RS-Momentum Normalized Trails\n- Return Scatter Matrix: Cross-Sectional Multi-Timeframe Alpha with OLS Linear Regression\n- Market News: Real-time RSS & Intelligence Wire')}
            className="hover:text-[#ffb800] transition-colors cursor-pointer"
          >
            [ SPECS ]
          </button>
          <button
            onClick={() => setModalContent('INSTITUTIONAL NOTICE\n\nTerminal data is synchronized for market breadth analytics, multi-sector relative momentum, and technical screening. Real-time encryption active under standard financial protocols.')}
            className="hover:text-[#ffb800] transition-colors cursor-pointer"
          >
            [ DISCLAIMER ]
          </button>
        </div>
      </footer>

      {/* Info Dialog */}
      {modalContent && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#050508] border border-[#ffb800] p-4 max-w-lg w-full text-[#e3e2e2] font-mono text-xs shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#333333] pb-2 mb-3">
              <span className="text-[#ffb800] font-bold">&gt; TERMINAL_SYSTEM_SPEC</span>
              <button
                onClick={() => setModalContent(null)}
                className="text-[#808080] hover:text-[#ffb800] font-bold px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <pre className="whitespace-pre-wrap leading-relaxed text-[11px] text-neutral-300 font-mono">
              {modalContent}
            </pre>
            <div className="mt-4 pt-2 border-t border-[#333333] flex justify-end">
              <button
                onClick={() => setModalContent(null)}
                className="px-3 py-1 bg-[#ffb800] text-black font-bold text-[10px] uppercase hover:bg-[#ffdca1] cursor-pointer"
              >
                ACKNOWLEDGE
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
