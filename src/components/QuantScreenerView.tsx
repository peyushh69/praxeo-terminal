import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  Search,
  Share2,
  Copy,
  Check,
  X,
  Sigma,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  QuantScreenerResponse,
  ScreenerStockItem,
  ScreenerStrategyId,
  BreakoutTiming,
} from '../types';
import {
  renderTop5ScreenerJpeg,
  renderSingleStockJpeg,
  formatBreakoutAge,
  type GeneratedShareImage,
} from '../utils/shareImage';
import { ShareImageModal } from './ShareImageModal';

type RecencyFilter = 'ALL' | 'TODAY' | 'THIS_WEEK';

interface StrategyMeta {
  id: ScreenerStrategyId;
  label: string;
  top5Title: string;
  formula: string;
  criteria: string[];
}

const STRATEGIES: StrategyMeta[] = [
  {
    id: 'LONG_TERM_BREAKOUT',
    label: 'Long-Term Breakout',
    top5Title: 'Top 5 New Breakouts',
    formula: 'Breakout Margin = (P - H_base) / H_base  ·  Z_120 = (P - μ_120) / σ_120  ·  RVOL = Vol / AvgVol_60D',
    criteria: [
      'Price clearing or testing prior 6M–5Y base resistance ceiling (Margin ≥ -3.5%)',
      'Confirmed uptrend alignment (Price > EMA 50 and Price > EMA 200)',
      'Ranked newest first: Today breakouts -> This Week -> Recent base expansions',
    ],
  },
  {
    id: 'SERIAL_HIGH',
    label: '52W & ATH Runners',
    top5Title: 'Top 5 · 52W & ATH Runners',
    formula: 'NewHighDays_15D = Σ I(C_i ≥ 0.992 · max(C_{i-250..i-1}))  ·  Dist_ATH = (P - ATH_5Y) / ATH_5Y',
    criteria: [
      'Trading within 5.5% of 52-Week High or making fresh 5-Year All-Time Highs',
      'Fresh today & this-week 52W/ATH prints prioritized at top of list',
      'Sustained upward close streak above EMA 20 with strong RSI(14) momentum',
    ],
  },
  {
    id: 'QUANT_MOMENTUM',
    label: 'Quant Momentum',
    top5Title: 'Top 5 Quant Momentum',
    formula: 'ln(P_t) = α + βt  ·  Clenow Score = (e^{252β} - 1) × R²  ·  Alpha_3M = R_stock(3M) - R_NIFTY(3M)',
    criteria: [
      'Positive annualized exponential slope (> +12%) with smooth regression fit (R² ≥ 0.45)',
      'Minervini Stage-2 EMA stack (Price > EMA 50 > EMA 150 > EMA 200)',
      'Positive 3-month relative strength alpha over NIFTY 50',
    ],
  },
  {
    id: 'VCP_SQUEEZE',
    label: 'VCP Squeeze',
    top5Title: 'Top 5 VCP Squeeze Setups',
    formula: 'VCP = σ_10D / σ_60D  ·  Coil_10D = (High_10D - Low_10D) / P  ·  PivotDist = (P - H_60D) / H_60D',
    criteria: [
      'Sharp volatility contraction (σ₁₀ / σ₆₀ ≤ 0.92) indicating supply absorption',
      'Tight 10-day price coil within -8% of the 60-day breakout pivot',
      'Primary trend structure intact (Price > EMA 50 and EMA 50 ≥ 0.97 × EMA 200)',
    ],
  },
];

function formatVolume(vol: number): string {
  if (!vol || isNaN(vol)) return '—';
  if (vol >= 10000000) return `${(vol / 10000000).toFixed(2)} Cr`;
  if (vol >= 100000) return `${(vol / 100000).toFixed(1)} L`;
  if (vol >= 1000) return `${(vol / 1000).toFixed(0)} K`;
  return String(vol);
}

function timingRank(t?: BreakoutTiming): number {
  if (t === 'TODAY') return 0;
  if (t === 'THIS_WEEK') return 1;
  if (t === 'RECENT') return 2;
  return 3;
}

const MiniSparkline: React.FC<{ values: number[]; positive: boolean; pivot?: number }> = ({
  values,
  positive,
  pivot,
}) => {
  if (!values || values.length < 2) return <span className="text-[#52525b]">—</span>;

  const minVal = Math.min(...values, pivot ?? Infinity);
  const maxVal = Math.max(...values, pivot ?? -Infinity);
  const range = maxVal - minVal || 1;
  const w = 68;
  const h = 20;

  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - minVal) / range) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const pivotY =
    pivot !== undefined && pivot >= minVal && pivot <= maxVal
      ? h - 2 - ((pivot - minVal) / range) * (h - 4)
      : null;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="inline-block overflow-visible">
      {pivotY !== null && (
        <line
          x1={0}
          y1={pivotY}
          x2={w}
          y2={pivotY}
          stroke="#ff3b00"
          strokeOpacity={0.4}
          strokeDasharray="2 2"
          strokeWidth={1}
        />
      )}
      <polyline fill="none" stroke={positive ? '#22c55e' : '#ef4444'} strokeWidth={1.4} points={pts} />
    </svg>
  );
};

const TearSheetChart: React.FC<{ stock: ScreenerStockItem }> = ({ stock }) => {
  const values = stock.sparkline || [];
  if (values.length < 2) return null;

  const minVal = Math.min(...values, stock.pivotLevel) * 0.99;
  const maxVal = Math.max(...values, stock.week52High) * 1.01;
  const range = maxVal - minVal || 1;
  const w = 460;
  const h = 104;

  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 8 - ((v - minVal) / range) * (h - 16);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPts = `0,${h} ${pts} ${w},${h}`;
  const pivotY = h - 8 - ((stock.pivotLevel - minVal) / range) * (h - 16);

  return (
    <div className="bg-[#09090b] border border-[#1f1f24] p-3">
      <div className="flex items-center justify-between text-[11px] text-[#71717a] mb-2 font-mono">
        <span>30-Session Trajectory</span>
        <span>
          Pivot ₹{stock.pivotLevel.toFixed(2)} · 52W High ₹{stock.week52High.toFixed(2)}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24 overflow-visible">
        <defs>
          <linearGradient id="tsCleanArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c55e" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <line
          x1={0}
          y1={pivotY}
          x2={w}
          y2={pivotY}
          stroke="#ff3b00"
          strokeOpacity={0.55}
          strokeDasharray="4 3"
          strokeWidth={1}
        />
        <polygon points={areaPts} fill="url(#tsCleanArea)" />
        <polyline fill="none" stroke="#22c55e" strokeWidth={1.8} points={pts} />
      </svg>
    </div>
  );
};

function getScoreForStrategy(stock: ScreenerStockItem, strategy: ScreenerStrategyId): number {
  switch (strategy) {
    case 'LONG_TERM_BREAKOUT':
      return stock.longTermBreakoutScore;
    case 'SERIAL_HIGH':
      return stock.serialHighScore;
    case 'QUANT_MOMENTUM':
      return stock.quantMomentumScore;
    case 'VCP_SQUEEZE':
      return stock.vcpSqueezeScore;
  }
}

function buildShareableStockPitch(stock: ScreenerStockItem, strategyMeta: StrategyMeta): string {
  const score = getScoreForStrategy(stock, strategyMeta.id);
  const age = formatBreakoutAge(stock, strategyMeta.id);
  return [
    `${stock.symbol} (NSE) — ${stock.name}`,
    `Sector: ${stock.sector} | ${strategyMeta.label} (${score}/100) | ${age.label}`,
    `Price: ₹${stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}% 1D)`,
    `Returns: 1M ${stock.return1M >= 0 ? '+' : ''}${stock.return1M.toFixed(1)}% | 3M ${stock.return3M >= 0 ? '+' : ''}${stock.return3M.toFixed(1)}% | 1Y ${stock.return1Y >= 0 ? '+' : ''}${stock.return1Y.toFixed(1)}%`,
    `52W High: ₹${stock.week52High.toFixed(2)} (${stock.distFrom52WHigh.toFixed(1)}%) | 5Y ATH: ₹${stock.allTimeHigh5Y.toFixed(2)} (${stock.distFromATH.toFixed(1)}%)`,
    `Base Ceiling (${stock.baseMonths}M): ₹${stock.pivotLevel.toFixed(2)} (${stock.breakoutMarginPercent >= 0 ? '+' : ''}${stock.breakoutMarginPercent.toFixed(1)}%)`,
    `Quant: Clenow R² ${stock.rSquared.toFixed(2)} | Alpha vs NIFTY ${stock.rsAlpha3M >= 0 ? '+' : ''}${stock.rsAlpha3M.toFixed(1)}% | VCP ${stock.vcpRatio.toFixed(2)} | RVOL ${stock.rvol.toFixed(1)}x`,
  ].join('\n');
}

export const QuantScreenerView: React.FC = () => {
  const [data, setData] = useState<QuantScreenerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [activeStrategy, setActiveStrategy] = useState<ScreenerStrategyId>('LONG_TERM_BREAKOUT');
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [recencyFilter, setRecencyFilter] = useState<RecencyFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showMathDrawer, setShowMathDrawer] = useState<boolean>(false);
  const [shareStock, setShareStock] = useState<ScreenerStockItem | null>(null);
  const [shareImage, setShareImage] = useState<GeneratedShareImage | null>(null);
  const [exportingJpeg, setExportingJpeg] = useState<boolean>(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const fetchScreener = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`/api/screener${force ? '?refresh=true' : ''}`, {
        timeout: 25000,
      });
      if (res.data?.success && res.data?.data) {
        setData(res.data.data);
      } else {
        throw new Error(res.data?.error || 'Failed to load screeners');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to run screeners');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScreener(false);
  }, [fetchScreener]);

  const activeStrategyMeta = useMemo(
    () => STRATEGIES.find((s) => s.id === activeStrategy) || STRATEGIES[0],
    [activeStrategy]
  );

  const rawStrategyList = useMemo((): ScreenerStockItem[] => {
    if (!data) return [];
    switch (activeStrategy) {
      case 'LONG_TERM_BREAKOUT':
        return data.longTermBreakouts || [];
      case 'SERIAL_HIGH':
        return data.serialHighRunners || [];
      case 'QUANT_MOMENTUM':
        return data.quantMomentum || [];
      case 'VCP_SQUEEZE':
        return data.vcpSqueeze || [];
    }
  }, [data, activeStrategy]);

  const supportsRecencyFilter =
    activeStrategy === 'LONG_TERM_BREAKOUT' || activeStrategy === 'SERIAL_HIGH';

  const recencyCounts = useMemo(() => {
    let today = 0;
    let thisWeek = 0;
    for (const st of rawStrategyList) {
      const d = activeStrategy === 'SERIAL_HIGH' ? st.daysSinceNewHigh : st.daysSinceBreakout;
      if (d === 0) today++;
      if (d <= 5) thisWeek++;
    }
    return { today, thisWeek };
  }, [rawStrategyList, activeStrategy]);

  const filteredStocks = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    return rawStrategyList
      .filter((st) => {
        if (selectedSector !== 'ALL' && st.sector !== selectedSector) return false;
        if (supportsRecencyFilter && recencyFilter !== 'ALL') {
          const d = activeStrategy === 'SERIAL_HIGH' ? st.daysSinceNewHigh : st.daysSinceBreakout;
          if (recencyFilter === 'TODAY' && d !== 0) return false;
          if (recencyFilter === 'THIS_WEEK' && d > 5) return false;
        }
        if (q) {
          return (
            st.symbol.toUpperCase().includes(q) ||
            st.name.toUpperCase().includes(q) ||
            st.sector.toUpperCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (activeStrategy === 'LONG_TERM_BREAKOUT') {
          return (
            timingRank(a.breakoutTiming) - timingRank(b.breakoutTiming) ||
            (a.daysSinceBreakout ?? 99) - (b.daysSinceBreakout ?? 99) ||
            b.longTermBreakoutScore - a.longTermBreakoutScore ||
            b.changePercent - a.changePercent
          );
        }
        if (activeStrategy === 'SERIAL_HIGH') {
          const aFresh = (a.daysSinceNewHigh ?? 99) <= 5 ? 0 : 1;
          const bFresh = (b.daysSinceNewHigh ?? 99) <= 5 ? 0 : 1;
          return (
            aFresh - bFresh ||
            (a.daysSinceNewHigh ?? 99) - (b.daysSinceNewHigh ?? 99) ||
            b.serialHighScore - a.serialHighScore ||
            b.newHighDays15D - a.newHighDays15D
          );
        }
        return getScoreForStrategy(b, activeStrategy) - getScoreForStrategy(a, activeStrategy);
      });
  }, [rawStrategyList, selectedSector, recencyFilter, searchQuery, activeStrategy, supportsRecencyFilter]);

  const top5Stocks = useMemo(() => filteredStocks.slice(0, 5), [filteredStocks]);

  const getSectorCount = (sec: {
    breakoutCount: number;
    serialHighCount: number;
    momentumCount: number;
    vcpCount: number;
  }) => {
    switch (activeStrategy) {
      case 'LONG_TERM_BREAKOUT':
        return sec.breakoutCount;
      case 'SERIAL_HIGH':
        return sec.serialHighCount;
      case 'QUANT_MOMENTUM':
        return sec.momentumCount;
      case 'VCP_SQUEEZE':
        return sec.vcpCount;
    }
  };

  const triggerToast = (msg: string) => {
    setCopyToast(msg);
    setTimeout(() => setCopyToast(null), 2400);
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      triggerToast(label);
    } catch {
      triggerToast('Clipboard unavailable');
    }
  };

  const handleShareTop5Jpeg = async () => {
    if (top5Stocks.length === 0 || exportingJpeg) return;
    setExportingJpeg(true);
    try {
      const recencyLabel =
        supportsRecencyFilter && recencyFilter === 'TODAY'
          ? 'Today Fresh Signals'
          : supportsRecencyFilter && recencyFilter === 'THIS_WEEK'
          ? 'This Week Trending'
          : activeStrategy === 'LONG_TERM_BREAKOUT' || activeStrategy === 'SERIAL_HIGH'
          ? 'Trending Newest First (Today & This Week)'
          : 'Top Quant Ranked Leaders';

      const subtitleParts = [
        selectedSector !== 'ALL' ? selectedSector : 'All Sectors',
        recencyLabel,
        `${filteredStocks.length} qualifying setups`,
      ];

      const dateSlug = new Date().toISOString().slice(0, 10);
      const strategySlug = activeStrategy.toLowerCase().replace(/_/g, '-');

      const img = await renderTop5ScreenerJpeg({
        title: activeStrategyMeta.top5Title,
        subtitle: subtitleParts.join('  ·  '),
        strategy: activeStrategy,
        stocks: top5Stocks,
        filename: `atthemoney-top5-${strategySlug}-${dateSlug}.jpg`,
      });
      setShareImage(img);
    } catch {
      triggerToast('Could not generate JPEG');
    } finally {
      setExportingJpeg(false);
    }
  };

  const handleShareSingleStockJpeg = async (stock: ScreenerStockItem) => {
    if (exportingJpeg) return;
    setExportingJpeg(true);
    try {
      const dateSlug = new Date().toISOString().slice(0, 10);
      const img = await renderSingleStockJpeg({
        stock,
        strategy: activeStrategy,
        strategyLabel: activeStrategyMeta.label,
        filename: `atthemoney-${stock.symbol.toLowerCase()}-${dateSlug}.jpg`,
      });
      setShareImage(img);
    } catch {
      triggerToast('Could not generate JPEG');
    } finally {
      setExportingJpeg(false);
    }
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4 relative">
      {/* Subtle Toast */}
      {copyToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#f4f4f5] text-[#09090b] px-3.5 py-2 text-xs font-semibold flex items-center gap-2 shadow-xl">
          <Check className="w-3.5 h-3.5" />
          <span>{copyToast}</span>
        </div>
      )}

      {/* 1. CLEAN SCREENER STRATEGY BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f1f24] pb-3">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {STRATEGIES.map((strat) => {
            const isActive = activeStrategy === strat.id;
            const count =
              !data
                ? 0
                : strat.id === 'LONG_TERM_BREAKOUT'
                ? data.longTermBreakouts.length
                : strat.id === 'SERIAL_HIGH'
                ? data.serialHighRunners.length
                : strat.id === 'QUANT_MOMENTUM'
                ? data.quantMomentum.length
                : data.vcpSqueeze.length;

            return (
              <button
                key={strat.id}
                onClick={() => {
                  setActiveStrategy(strat.id);
                  setRecencyFilter('ALL');
                }}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-[#27272a] text-white'
                    : 'text-[#8e8e98] hover:text-white'
                }`}
              >
                <span>{strat.label}</span>
                <span className="font-mono text-[11px] text-[#71717a]">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMathDrawer(!showMathDrawer)}
            className={`px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer flex items-center gap-1.5 ${
              showMathDrawer
                ? 'bg-[#27272a] border-[#3f3f46] text-white'
                : 'border-[#232329] text-[#a1a1aa] hover:text-white'
            }`}
          >
            <Sigma className="w-3.5 h-3.5" />
            <span>Formula</span>
          </button>

          <button
            onClick={handleShareTop5Jpeg}
            disabled={top5Stocks.length === 0 || exportingJpeg}
            className="px-3 py-1.5 text-xs font-semibold bg-[#ff3b00] hover:bg-[#ff521a] text-black transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{exportingJpeg ? 'Rendering...' : 'Share Top 5 JPEG'}</span>
          </button>
        </div>
      </div>

      {/* 2. EXPANDABLE FORMULA SPEC */}
      {showMathDrawer && (
        <div className="bg-[#111114] border border-[#27272a] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">{activeStrategyMeta.label} · Model</span>
            <button onClick={() => setShowMathDrawer(false)} className="text-[#71717a] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="font-mono text-xs text-[#ff3b00] bg-[#09090b] border border-[#1f1f24] px-3 py-2 overflow-x-auto">
            {activeStrategyMeta.formula}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-[#a1a1aa]">
            {activeStrategyMeta.criteria.map((c, idx) => (
              <div key={idx} className="leading-relaxed">
                <span className="text-[#71717a] font-mono mr-1.5">{idx + 1}.</span>
                {c}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SINGLE-LINE SECTOR FILTER STRIP + RECENCY FILTER + SEARCH */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1 min-w-0">
          <button
            onClick={() => setSelectedSector('ALL')}
            className={`px-2.5 py-1 text-xs whitespace-nowrap transition-colors cursor-pointer ${
              selectedSector === 'ALL'
                ? 'text-white font-semibold border-b border-[#ff3b00]'
                : 'text-[#71717a] hover:text-[#e4e4e7]'
            }`}
          >
            All Sectors ({rawStrategyList.length})
          </button>

          {data?.sectorBreakdown
            .filter((sec) => getSectorCount(sec) > 0)
            .map((sec) => {
              const count = getSectorCount(sec);
              const isSelected = selectedSector === sec.sector;
              return (
                <button
                  key={sec.sector}
                  onClick={() => setSelectedSector(isSelected ? 'ALL' : sec.sector)}
                  className={`px-2.5 py-1 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white font-semibold border-b border-[#ff3b00]'
                      : 'text-[#71717a] hover:text-[#e4e4e7]'
                  }`}
                >
                  {sec.sector} <span className="font-mono text-[11px] opacity-75">({count})</span>
                </button>
              );
            })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {supportsRecencyFilter && (
            <div className="flex items-center bg-[#111114] border border-[#232329] p-0.5 text-[11px]">
              <button
                onClick={() => setRecencyFilter('ALL')}
                className={`px-2 py-1 transition-colors cursor-pointer ${
                  recencyFilter === 'ALL'
                    ? 'bg-[#27272a] text-white font-medium'
                    : 'text-[#71717a] hover:text-white'
                }`}
              >
                Newest
              </button>
              <button
                onClick={() => setRecencyFilter('TODAY')}
                className={`px-2 py-1 transition-colors cursor-pointer ${
                  recencyFilter === 'TODAY'
                    ? 'bg-[#27272a] text-[#22c55e] font-medium'
                    : 'text-[#71717a] hover:text-white'
                }`}
              >
                Today ({recencyCounts.today})
              </button>
              <button
                onClick={() => setRecencyFilter('THIS_WEEK')}
                className={`px-2 py-1 transition-colors cursor-pointer ${
                  recencyFilter === 'THIS_WEEK'
                    ? 'bg-[#27272a] text-[#ff3b00] font-medium'
                    : 'text-[#71717a] hover:text-white'
                }`}
              >
                This Week ({recencyCounts.thisWeek})
              </button>
            </div>
          )}

          <div className="flex items-center bg-[#111114] border border-[#232329] focus-within:border-[#3f3f46] px-2.5 h-7">
            <Search className="w-3.5 h-3.5 text-[#71717a] mr-1.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter symbol..."
              className="bg-transparent text-xs text-white placeholder-[#52525b] focus:outline-none w-28 sm:w-36"
            />
          </div>
        </div>
      </div>

      {/* 4. TOP 5 TRENDING SPOTLIGHT BOX WITH TOP SHARE BUTTON */}
      {top5Stocks.length > 0 && (
        <section className="bg-[#111114] border border-[#1f1f24] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#1f1f24] flex flex-wrap items-center justify-between gap-2 bg-[#0e0e11]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-1.5 h-1.5 bg-[#ff3b00] shrink-0" />
              <h2 className="text-[13px] font-semibold text-white tracking-tight truncate">
                {activeStrategyMeta.top5Title}
              </h2>
              <span className="text-[11px] text-[#71717a] hidden sm:inline">
                · {supportsRecencyFilter ? 'Trending Newest First (Today & This Week)' : 'Top Ranked'}
                {selectedSector !== 'ALL' ? ` · ${selectedSector}` : ''}
              </span>
            </div>

            <button
              onClick={handleShareTop5Jpeg}
              disabled={exportingJpeg}
              className="px-2.5 py-1 text-xs font-medium border border-[#27272a] bg-[#16161b] hover:border-[#ff3b00] hover:text-[#ff3b00] text-[#e4e4e7] transition-colors cursor-pointer flex items-center gap-1.5"
              title="Export Top 5 box as high-quality JPEG photo"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share JPEG</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#1c1c22]">
            {top5Stocks.map((stock, idx) => {
              const score = getScoreForStrategy(stock, activeStrategy);
              const age = formatBreakoutAge(stock, activeStrategy);
              return (
                <div
                  key={stock.symbol}
                  onClick={() => setShareStock(stock)}
                  className="p-3.5 hover:bg-[#16161b] transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[#71717a]">0{idx + 1}</span>
                        <span className="text-xs font-semibold text-white truncate">{stock.symbol}</span>
                      </div>
                      <div className="text-[11px] text-[#71717a] truncate mt-0.5">{stock.sector}</div>
                    </div>
                    <span
                      className="font-mono text-[10px] font-semibold shrink-0"
                      style={{ color: age.color }}
                    >
                      {age.label === 'TODAY'
                        ? 'Today'
                        : age.label.includes('WEEK')
                        ? age.label.replace(' · WEEK', '')
                        : age.label}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between font-mono">
                    <span className="text-sm font-semibold text-white">
                      ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        stock.changePercent >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                      }`}
                    >
                      {stock.changePercent >= 0 ? '+' : ''}
                      {stock.changePercent.toFixed(2)}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[#1a1a20] text-[11px] font-mono text-[#71717a]">
                    <MiniSparkline
                      values={stock.sparkline}
                      positive={stock.return1M >= 0}
                      pivot={stock.pivotLevel}
                    />
                    <span className="text-[#e4e4e7] font-semibold">{score}/100</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. MAIN INSTITUTIONAL DATA TABLE */}
      <div className="bg-[#111114] border border-[#1f1f24] overflow-hidden">
        {error && (
          <div className="px-4 py-3 text-xs text-[#ef4444] border-b border-[#1f1f24] flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={() => fetchScreener(true)}
              className="text-white underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead className="bg-[#111114] border-b border-[#1f1f24] text-[11px] text-[#71717a] font-medium">
              <tr>
                <th className="py-2.5 px-4 font-medium">Symbol</th>
                <th className="py-2.5 px-3 font-medium">Sector</th>
                {supportsRecencyFilter && (
                  <th className="py-2.5 px-3 font-medium">Timing</th>
                )}
                <th className="py-2.5 px-3 text-right font-medium">Price</th>
                <th className="py-2.5 px-3 text-right font-medium">1D</th>
                <th className="py-2.5 px-3 text-right font-medium">3M</th>

                {activeStrategy === 'LONG_TERM_BREAKOUT' && (
                  <>
                    <th className="py-2.5 px-3 text-right font-medium">Base · Pivot</th>
                    <th className="py-2.5 px-3 text-right font-medium">Z-120 · RVOL</th>
                  </>
                )}
                {activeStrategy === 'SERIAL_HIGH' && (
                  <>
                    <th className="py-2.5 px-3 text-right font-medium">15D Highs · Streak</th>
                    <th className="py-2.5 px-3 text-right font-medium">52W / ATH</th>
                  </>
                )}
                {activeStrategy === 'QUANT_MOMENTUM' && (
                  <>
                    <th className="py-2.5 px-3 text-right font-medium">Clenow · R²</th>
                    <th className="py-2.5 px-3 text-right font-medium">3M Alpha</th>
                  </>
                )}
                {activeStrategy === 'VCP_SQUEEZE' && (
                  <>
                    <th className="py-2.5 px-3 text-right font-medium">VCP · 10D Coil</th>
                    <th className="py-2.5 px-3 text-right font-medium">To Pivot</th>
                  </>
                )}

                <th className="py-2.5 px-3 text-center font-medium">30D</th>
                <th className="py-2.5 px-3 text-right font-medium">Score</th>
                <th className="py-2.5 px-4 text-right font-medium w-16">Share</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#1a1a1f] text-xs">
              {loading && !data ? (
                <tr>
                  <td colSpan={supportsRecencyFilter ? 11 : 10} className="py-16 text-center text-[#71717a]">
                    Scanning NSE equities...
                  </td>
                </tr>
              ) : filteredStocks.length === 0 ? (
                <tr>
                  <td colSpan={supportsRecencyFilter ? 11 : 10} className="py-12 text-center text-[#71717a]">
                    No stocks match the current filter.
                  </td>
                </tr>
              ) : (
                filteredStocks.map((stock) => {
                  const score = getScoreForStrategy(stock, activeStrategy);
                  const scoreColor =
                    score >= 78 ? 'text-[#22c55e]' : score >= 62 ? 'text-[#ff3b00]' : 'text-[#d4d4d8]';
                  const age = formatBreakoutAge(stock, activeStrategy);

                  return (
                    <tr
                      key={stock.symbol}
                      onClick={() => setShareStock(stock)}
                      className="hover:bg-[#16161a] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{stock.symbol}</div>
                        <div className="text-[11px] text-[#71717a] truncate max-w-[190px]">
                          {stock.name}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-[#a1a1aa]">{stock.sector}</td>

                      {supportsRecencyFilter && (
                        <td className="py-2.5 px-3 font-mono text-[11px] font-medium whitespace-nowrap">
                          <span style={{ color: age.color }}>{age.label}</span>
                        </td>
                      )}

                      <td className="py-2.5 px-3 text-right font-mono text-[#f4f4f5]">
                        ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td
                        className={`py-2.5 px-3 text-right font-mono font-medium ${
                          stock.changePercent >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                        }`}
                      >
                        {stock.changePercent >= 0 ? '+' : ''}
                        {stock.changePercent.toFixed(2)}%
                      </td>

                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          stock.return3M >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                        }`}
                      >
                        {stock.return3M >= 0 ? '+' : ''}
                        {stock.return3M.toFixed(1)}%
                      </td>

                      {activeStrategy === 'LONG_TERM_BREAKOUT' && (
                        <>
                          <td className="py-2.5 px-3 text-right font-mono">
                            <div className="text-[#f4f4f5]">
                              {stock.baseMonths}M · ₹{stock.pivotLevel.toFixed(0)}
                            </div>
                            <div className={`text-[11px] ${stock.breakoutMarginPercent >= 0 ? 'text-[#22c55e]' : 'text-[#ff3b00]'}`}>
                              {stock.breakoutMarginPercent >= 0 ? '+' : ''}
                              {stock.breakoutMarginPercent.toFixed(1)}%
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[#a1a1aa]">
                            <div>{stock.zScore120.toFixed(1)}σ</div>
                            <div className="text-[11px] text-[#71717a]">{stock.rvol.toFixed(1)}x Vol</div>
                          </td>
                        </>
                      )}

                      {activeStrategy === 'SERIAL_HIGH' && (
                        <>
                          <td className="py-2.5 px-3 text-right font-mono">
                            <div className="text-[#22c55e] font-medium">{stock.newHighDays15D}/15d</div>
                            <div className="text-[11px] text-[#71717a]">{stock.consecutiveUpStreak}d streak</div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[#a1a1aa]">
                            <div>52W {stock.distFrom52WHigh.toFixed(1)}%</div>
                            <div className="text-[11px] text-[#ff3b00]">
                              {stock.distFromATH >= -0.5 ? 'At ATH' : `ATH ${stock.distFromATH.toFixed(1)}%`}
                            </div>
                          </td>
                        </>
                      )}

                      {activeStrategy === 'QUANT_MOMENTUM' && (
                        <>
                          <td className="py-2.5 px-3 text-right font-mono">
                            <div className="text-white">{stock.clenowScore.toFixed(0)}</div>
                            <div className="text-[11px] text-[#71717a]">R² {stock.rSquared.toFixed(2)}</div>
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono font-medium ${
                              stock.rsAlpha3M >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                            }`}
                          >
                            {stock.rsAlpha3M >= 0 ? '+' : ''}
                            {stock.rsAlpha3M.toFixed(1)}%
                          </td>
                        </>
                      )}

                      {activeStrategy === 'VCP_SQUEEZE' && (
                        <>
                          <td className="py-2.5 px-3 text-right font-mono">
                            <div className="text-white">{stock.vcpRatio.toFixed(2)}</div>
                            <div className="text-[11px] text-[#71717a]">{stock.range10DPercent.toFixed(1)}% coil</div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[#a1a1aa]">
                            {stock.distFrom60DPivot.toFixed(1)}%
                          </td>
                        </>
                      )}

                      <td className="py-2.5 px-3 text-center">
                        <MiniSparkline
                          values={stock.sparkline}
                          positive={stock.return1M >= 0}
                          pivot={stock.pivotLevel}
                        />
                      </td>

                      <td className={`py-2.5 px-3 text-right font-mono font-semibold ${scoreColor}`}>
                        {score}
                      </td>

                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleShareSingleStockJpeg(stock);
                          }}
                          className="p-1.5 text-[#71717a] hover:text-[#ff3b00] transition-colors cursor-pointer"
                          title={`Share ${stock.symbol} JPEG photo`}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. SINGLE STOCK RESEARCH BRIEF MODAL (WITH SHARE JPEG PHOTO BUTTON) */}
      {shareStock && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShareStock(null)}
        >
          <div
            className="w-full max-w-xl bg-[#111114] border border-[#27272a] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#1f1f24] flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span>{shareStock.symbol}</span>
                  <span className="text-[#52525b]">·</span>
                  <span className="text-[#a1a1aa] font-normal truncate">{shareStock.name}</span>
                </div>
                <div className="text-xs text-[#71717a] mt-0.5">
                  {shareStock.sector} · Score {getScoreForStrategy(shareStock, activeStrategy)}/100 ·{' '}
                  {formatBreakoutAge(shareStock, activeStrategy).label}
                </div>
              </div>
              <button
                onClick={() => setShareStock(null)}
                className="p-1 text-[#71717a] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                <div className="bg-[#09090b] border border-[#1f1f24] p-3">
                  <div className="text-[10px] text-[#71717a] uppercase">Price</div>
                  <div className="text-sm font-semibold text-white mt-1">
                    ₹{shareStock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${shareStock.changePercent >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                    {shareStock.changePercent >= 0 ? '+' : ''}{shareStock.changePercent.toFixed(2)}%
                  </div>
                </div>

                <div className="bg-[#09090b] border border-[#1f1f24] p-3">
                  <div className="text-[10px] text-[#71717a] uppercase">3M Return</div>
                  <div className={`text-sm font-semibold mt-1 ${shareStock.return3M >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                    {shareStock.return3M >= 0 ? '+' : ''}{shareStock.return3M.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-[#71717a] mt-0.5">
                    1Y {shareStock.return1Y >= 0 ? '+' : ''}{shareStock.return1Y.toFixed(1)}%
                  </div>
                </div>

                <div className="bg-[#09090b] border border-[#1f1f24] p-3">
                  <div className="text-[10px] text-[#71717a] uppercase">52W High</div>
                  <div className="text-sm font-semibold text-white mt-1">
                    ₹{shareStock.week52High.toFixed(1)}
                  </div>
                  <div className="text-[11px] text-[#71717a] mt-0.5">
                    {shareStock.distFrom52WHigh.toFixed(1)}% away
                  </div>
                </div>

                <div className="bg-[#09090b] border border-[#1f1f24] p-3">
                  <div className="text-[10px] text-[#71717a] uppercase">RVOL / Vol</div>
                  <div className="text-sm font-semibold text-white mt-1">
                    {shareStock.rvol.toFixed(1)}x
                  </div>
                  <div className="text-[11px] text-[#71717a] mt-0.5">
                    {formatVolume(shareStock.volume)}
                  </div>
                </div>
              </div>

              <TearSheetChart stock={shareStock} />

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
                <div className="bg-[#09090b] border border-[#1f1f24] px-3 py-2 flex justify-between">
                  <span className="text-[#71717a]">Base</span>
                  <span className="text-white">{shareStock.baseMonths}M</span>
                </div>
                <div className="bg-[#09090b] border border-[#1f1f24] px-3 py-2 flex justify-between">
                  <span className="text-[#71717a]">Z-120</span>
                  <span className="text-white">{shareStock.zScore120.toFixed(2)}σ</span>
                </div>
                <div className="bg-[#09090b] border border-[#1f1f24] px-3 py-2 flex justify-between">
                  <span className="text-[#71717a]">R² Fit</span>
                  <span className="text-white">{shareStock.rSquared.toFixed(2)}</span>
                </div>
                <div className="bg-[#09090b] border border-[#1f1f24] px-3 py-2 flex justify-between">
                  <span className="text-[#71717a]">VCP</span>
                  <span className="text-white">{shareStock.vcpRatio.toFixed(2)}</span>
                </div>
                <div className="bg-[#09090b] border border-[#1f1f24] px-3 py-2 flex justify-between">
                  <span className="text-[#71717a]">Alpha</span>
                  <span className={shareStock.rsAlpha3M >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                    {shareStock.rsAlpha3M >= 0 ? '+' : ''}{shareStock.rsAlpha3M.toFixed(1)}%
                  </span>
                </div>
                <div className="bg-[#09090b] border border-[#1f1f24] px-3 py-2 flex justify-between">
                  <span className="text-[#71717a]">RSI 14</span>
                  <span className="text-white">{shareStock.rsi14.toFixed(0)}</span>
                </div>
              </div>

              <pre className="bg-[#09090b] border border-[#1f1f24] p-3 text-[11px] text-[#a1a1aa] whitespace-pre-wrap font-mono leading-relaxed select-text">
                {buildShareableStockPitch(shareStock, activeStrategyMeta)}
              </pre>
            </div>

            <div className="px-5 py-3 border-t border-[#1f1f24] flex items-center justify-end gap-2">
              <button
                onClick={() => setShareStock(null)}
                className="px-3 py-1.5 text-xs text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() =>
                  handleCopyText(
                    buildShareableStockPitch(shareStock, activeStrategyMeta),
                    `${shareStock.symbol} brief copied`
                  )
                }
                className="px-3 py-1.5 border border-[#27272a] bg-[#09090b] hover:border-[#3f3f46] text-[#d4d4d8] hover:text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Text</span>
              </button>
              <button
                onClick={() => handleShareSingleStockJpeg(shareStock)}
                disabled={exportingJpeg}
                className="px-4 py-1.5 bg-[#ff3b00] hover:bg-[#ff521a] text-black text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Share JPEG</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. HIGH-QUALITY JPEG PHOTO SHARE PREVIEW MODAL */}
      <ShareImageModal image={shareImage} onClose={() => setShareImage(null)} />
    </div>
  );
};
