import React, { useState, useEffect } from 'react';
import { ArrowRight, Compass, Layers, Quote, Sliders, Terminal } from 'lucide-react';
import { LiveMarketNewsTerminal } from './LiveMarketNewsTerminal';
import { SECTORAL_INDICES } from '../data/sectoralIndices';

interface Level1HomepageProps {
  onEnterBreadth: () => void;
  onEnterRotation: () => void;
  onEnterScatter: () => void;
  onEnterNews?: () => void;
}

interface MarketQuote {
  quote: string;
  author: string;
}

const MARKET_QUOTES: MarketQuote[] = [
  {
    quote: "In God we trust. All others must bring data.",
    author: "W. Edwards Deming",
  },
  {
    quote: "Markets are never wrong; opinions often are.",
    author: "Jesse Livermore",
  },
  {
    quote: "Price is the final arbiter.",
    author: "Paul Tudor Jones",
  },
  {
    quote: "You can't predict. You can prepare.",
    author: "Howard Marks",
  },
  {
    quote: "Amateurs think about how much money they can make. Professionals think about how much money they could lose.",
    author: "Jack Schwager",
  },
  {
    quote: "The stock market is a device for transferring money from the impatient to the patient.",
    author: "Warren Buffett",
  },
  {
    quote: "It is not what happens in the market that matters; it is how you react to it.",
    author: "Mark Douglas",
  },
  {
    quote: "If you personalize losses, you can't trade.",
    author: "Bruce Kovner",
  },
  {
    quote: "Don't anticipate and move without market confirmation.",
    author: "Jesse Livermore",
  },
  {
    quote: "Trend following is an exercise in observing and responding to the ever-present moment of now.",
    author: "Ed Seykota",
  },
  {
    quote: "It's not whether you're right or wrong, but how much you make when you're right and how much you lose when you're wrong.",
    author: "George Soros",
  },
  {
    quote: "There is nothing new in Wall Street. Whatever happens today has happened before and will happen again.",
    author: "Jesse Livermore",
  },
  {
    quote: "Risk comes from not knowing what you're doing.",
    author: "Warren Buffett",
  },
  {
    quote: "The trend is your friend until the end when it bends.",
    author: "Ed Seykota",
  },
  {
    quote: "Losers average losers.",
    author: "Paul Tudor Jones",
  },
  {
    quote: "I always define my risk, and I don't have to worry about it.",
    author: "Tony Saliba",
  },
  {
    quote: "The elements of good trading are: 1. Cutting losses, 2. Cutting losses, and 3. Cutting losses.",
    author: "Ed Seykota",
  },
  {
    quote: "Do more of what works and less of what doesn't.",
    author: "Steve Clark",
  },
  {
    quote: "The core of the problem is that people don't understand randomness.",
    author: "Nassim Nicholas Taleb",
  },
  {
    quote: "There are old traders and there are bold traders, but there are very few old, bold traders.",
    author: "Ed Seykota",
  },
];

export const Level1Homepage: React.FC<Level1HomepageProps> = ({
  onEnterBreadth,
  onEnterRotation,
  onEnterScatter,
  onEnterNews,
}) => {
  const [quoteIndex, setQuoteIndex] = useState<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('praxeo_quote_index');
      let nextIndex = 0;
      if (saved !== null && !isNaN(parseInt(saved, 10))) {
        nextIndex = (parseInt(saved, 10) + 1) % MARKET_QUOTES.length;
      } else {
        nextIndex = 0;
      }
      localStorage.setItem('praxeo_quote_index', nextIndex.toString());
      setQuoteIndex(nextIndex);
    } catch {
      setQuoteIndex(0);
    }
  }, []);

  const currentQuote = MARKET_QUOTES[quoteIndex] || MARKET_QUOTES[0];

  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-[#000000] flex flex-col justify-start px-3 sm:px-6 lg:px-8 py-5 select-none relative font-mono">
      
      {/* 1. TOP CENTER QUOTE SECTION */}
      <div className="w-full max-w-6xl mx-auto mb-5 text-center">
        <div className="inline-flex items-start sm:items-center gap-3 bg-[#0a0a0a] border border-[#333333] hover:border-[#ffb800] p-3 sm:px-5 sm:py-3.5 max-w-3xl mx-auto text-left transition-all">
          <Quote className="w-4 h-4 text-[#ffb800] shrink-0 mt-0.5 sm:mt-0 opacity-90" />
          <div className="space-y-1 flex-1">
            <p className="text-[#e3e2e2] text-xs sm:text-sm font-mono font-medium tracking-normal leading-relaxed">
              &ldquo;{currentQuote.quote}&rdquo;
            </p>
            <div className="flex items-center justify-between text-[#808080] text-[10px] sm:text-[11px] font-mono">
              <span className="text-[#ffb800] font-semibold">— {currentQuote.author}</span>
              <span className="text-[9px] text-[#00ffff] font-mono">[ DAILY_WISDOM ]</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN 2-COLUMN SPLIT DASHBOARD */}
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT COLUMN: 3 Primary Launch Cards */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          
          <div className="flex items-center justify-between px-1 border-b border-[#262626] pb-1.5">
            <span className="font-mono text-[11px] text-[#ffb800] font-bold tracking-wider flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-[#ffb800]" />
              &gt; PRIMARY_SUITE_MODULES
            </span>
            <span className="text-[#00ffff] font-mono text-[10px]">
              3 ENGINES ACTIVE
            </span>
          </div>

          {/* OPTION 01: MARKET BREADTH */}
          <div className="w-full bg-[#050508] border border-[#333333] hover:border-[#ffb800] p-4 text-left space-y-3 transition-all duration-150 shadow-md group">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#111118] border border-[#333333] flex items-center justify-center shrink-0 group-hover:border-[#ffb800] transition-colors">
                  <Layers className="w-4.5 h-4.5 text-[#ffb800]" />
                </div>
                <div>
                  <h2 className="font-mono font-bold text-xs sm:text-sm text-[#ffb800] tracking-wide">
                    MARKET BREADTH MATRIX
                  </h2>
                  <p className="text-[10px] text-[#808080] font-mono">
                    Advance/Decline & 52-Week Multi-Sector Health
                  </p>
                </div>
              </div>
              <span className="px-1.5 py-0.5 text-[9px] font-mono bg-[#111118] text-[#00ffff] border border-[#00ffff]/30">
                {SECTORAL_INDICES.length} INDICES
              </span>
            </div>

            <p className="text-[11px] text-neutral-400 font-mono leading-relaxed">
              Quantitative participation tracking across EMA 9, 20, 50, 100 & 200, Golden Stacks, RSI(14) & MACD for all Indian broad market and sectoral benchmarks.
            </p>

            <button
              id="btn-market-breadth-launch"
              onClick={onEnterBreadth}
              className="w-full py-2.5 bg-[#ffb800] hover:bg-[#ffdca1] text-black font-mono text-xs font-bold tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <span>[ LAUNCH MARKET BREADTH ]</span>
              <ArrowRight className="w-3.5 h-3.5 text-black" />
            </button>
          </div>

          {/* OPTION 02: SECTOR ROTATION MATRIX */}
          <div className="w-full bg-[#050508] border border-[#333333] hover:border-[#ffb800] p-4 text-left space-y-3 transition-all duration-150 shadow-md group">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#111118] border border-[#333333] flex items-center justify-center shrink-0 group-hover:border-[#ffb800] transition-colors">
                  <Compass className="w-4.5 h-4.5 text-[#00ffff]" />
                </div>
                <div>
                  <h2 className="font-mono font-bold text-xs sm:text-sm text-[#00ffff] tracking-wide">
                    SECTOR ROTATION MATRIX
                  </h2>
                  <p className="text-[10px] text-[#808080] font-mono">
                    Relative Strength vs Momentum (1W to 5Y RRG)
                  </p>
                </div>
              </div>
              <span className="px-1.5 py-0.5 text-[9px] font-mono bg-[#111118] text-[#ffb800] border border-[#ffb800]/30">
                JdK RRG
              </span>
            </div>

            <p className="text-[11px] text-neutral-400 font-mono leading-relaxed">
              Relative Rotation Graph mapping leading, weakening, lagging, and improving sector clusters against the Nifty 50 (^NSEI) benchmark with interactive historical trails.
            </p>

            <button
              id="btn-rotation-matrix-launch"
              onClick={onEnterRotation}
              className="w-full py-2.5 bg-[#111118] hover:bg-[#ffb800] hover:text-black text-[#ffb800] border border-[#ffb800] font-mono text-xs font-bold tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <span>[ LAUNCH ROTATION MATRIX ]</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* OPTION 03: RETURN SCATTER PLOT */}
          <div className="w-full bg-[#050508] border border-[#333333] hover:border-[#ffb800] p-4 text-left space-y-3 transition-all duration-150 shadow-md group">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#111118] border border-[#333333] flex items-center justify-center shrink-0 group-hover:border-[#ffb800] transition-colors">
                  <Sliders className="w-4.5 h-4.5 text-[#00ff00]" />
                </div>
                <div>
                  <h2 className="font-mono font-bold text-xs sm:text-sm text-[#00ff00] tracking-wide flex items-center gap-2">
                    <span>RETURN SCATTER PLOT</span>
                  </h2>
                  <p className="text-[10px] text-[#808080] font-mono">
                    Koyfin-Style Cross-Sectional Alpha & Regression
                  </p>
                </div>
              </div>
              <span className="px-1.5 py-0.5 text-[9px] font-mono bg-[#111118] text-[#00ff00] border border-[#00ff00]/30">
                5 BENCHMARKS
              </span>
            </div>

            <p className="text-[11px] text-neutral-400 font-mono leading-relaxed">
              Cross-sectional return regression matrix for Nifty 50, 500, Next 50, Midcap & Smallcap with multi-timeframe linear fit, correlation & quadrant leaders.
            </p>

            <button
              id="btn-scatter-plot-launch"
              onClick={onEnterScatter}
              className="w-full py-2.5 bg-[#111118] hover:bg-[#00ff00] hover:text-black text-[#00ff00] border border-[#00ff00] font-mono text-xs font-bold tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <span>[ LAUNCH SCATTER PLOT ]</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Small Feature Footnote */}
          <div className="text-[9px] text-[#808080] font-mono px-1 flex items-center justify-between pt-1">
            <span>REAL-TIME NSE DATA FEED</span>
            <span>PROPRIETARY QUANT ALGO</span>
          </div>

        </div>

        {/* RIGHT COLUMN: Real-time India Financial News Terminal */}
        <div className="lg:col-span-7 flex flex-col space-y-2">
          <div className="flex items-center justify-between px-1 border-b border-[#262626] pb-1.5 flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#00ff00] animate-ping" />
              <span className="font-mono text-[11px] text-[#ffb800] font-bold tracking-wider">
                &gt; LIVE_FINANCIAL_INTELLIGENCE_WIRE
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[9px] font-mono text-[#00ffff]">
                NSE / BSE RSS FEED
              </span>
              {onEnterNews && (
                <button
                  onClick={onEnterNews}
                  className="px-2 py-0.5 bg-[#ffb800] text-black font-bold text-[9px] font-mono hover:bg-[#ffdca1] transition-colors cursor-pointer"
                >
                  [ OPEN TERMINAL READER ↗ ]
                </button>
              )}
            </div>
          </div>

          {/* Terminal Box */}
          <LiveMarketNewsTerminal />
        </div>

      </div>

    </div>
  );
};
