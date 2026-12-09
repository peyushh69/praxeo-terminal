import React, { useState, useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { SECTORAL_INDICES } from '../data/sectoralIndices';
import type { MarketBreadthResponse, StockBreadthItem } from '../types';
import { HistoricalBreadthHeatmap } from './HistoricalBreadthHeatmap';
import { StockTable } from './StockTable';
import { StockDetailModal } from './StockDetailModal';
import { ShareImageModal } from './ShareImageModal';
import { renderSvgChartJpeg, type GeneratedShareImage } from '../utils/shareImage';
import {
  ArrowLeft,
  Activity,
  Scale,
  Zap,
  ChevronDown,
  RefreshCw,
  Table,
  LineChart as ChartIcon,
  LayoutGrid,
  Share2,
} from 'lucide-react';

interface Level3IndexDetailProps {
  data: MarketBreadthResponse;
  loading: boolean;
  onRefresh: () => void;
  onBackHome: () => void;
  onSelectIndex: (indexId: string) => void;
}

export const Level3IndexDetail: React.FC<Level3IndexDetailProps> = ({
  data,
  loading,
  onRefresh,
  onBackHome,
  onSelectIndex,
}) => {
  // Historical chart timeframe state: '3M' (approx 65 trading days) or '6M' (approx 130 trading days)
  const [timeframe, setTimeframe] = useState<'3M' | '6M'>('3M');
  // View mode for historical breadth: 'HEATMAP' (table format from photo) vs 'CHART' (line graph) vs 'BOTH'
  const [historicalViewMode, setHistoricalViewMode] = useState<'HEATMAP' | 'CHART' | 'BOTH'>('HEATMAP');
  // Selected line filter for historical chart
  const [activeLineFilter, setActiveLineFilter] = useState<'ALL' | 'EMA9' | 'EMA20' | 'EMA50' | 'EMA100' | 'EMA200'>('ALL');
  // Expanded stock lists for each EMA
  const [expandedEma, setExpandedEma] = useState<string | null>(null);
  // Selected stock for detailed technical analysis modal
  const [selectedStock, setSelectedStock] = useState<StockBreadthItem | null>(null);
  const [activeStockFilter, setActiveStockFilter] = useState<string>('all');
  const [selectedStockSector, setSelectedStockSector] = useState<string>('All Sectors');
  const [shareImage, setShareImage] = useState<GeneratedShareImage | null>(null);
  const [exportingJpeg, setExportingJpeg] = useState<boolean>(false);
  const breadthChartContainerRef = useRef<HTMLDivElement>(null);

  const totalStocks = data.summary.totalStocks || 1;
  const currentIdxDef = SECTORAL_INDICES.find(s => s.id === data.indexId) || SECTORAL_INDICES[0];

  // Slice historical data based on selected timeframe
  const chartData = useMemo(() => {
    const series = data.timeSeriesBreadth || [];
    if (timeframe === '3M') {
      return series.slice(-65);
    }
    return series.slice(-130);
  }, [data.timeSeriesBreadth, timeframe]);

  // Clean EMA Table Rows configuration
  const emaRows = [
    {
      id: 'ema9',
      label: 'EMA 9',
      category: '9D Momentum',
      metric: data.summary.aboveEma9,
      color: '#ff3b00', // Neon Orange
      description: 'Immediate 9-day impulse and momentum flow.',
    },
    {
      id: 'ema20',
      label: 'EMA 20',
      category: '20D Swing',
      metric: data.summary.aboveEma20,
      color: '#ffffff', // Neon Sky Blue
      description: 'Standard 20-day swing trading trend benchmark.',
    },
    {
      id: 'ema50',
      label: 'EMA 50',
      category: '50D Anchor',
      metric: data.summary.aboveEma50,
      color: '#ff8800', // Neon Lime
      description: 'Institutional accumulation & pullback support line.',
    },
    {
      id: 'ema100',
      label: 'EMA 100',
      category: '100D Primary',
      metric: data.summary.aboveEma100,
      color: '#c084fc', // Neon Violet
      description: 'Mid-term macro trend health and structural support.',
    },
    {
      id: 'ema200',
      label: 'EMA 200',
      category: '200D Macro',
      metric: data.summary.aboveEma200,
      color: '#ff3b00', // Neon Amber
      description: 'Long-term structural baseline separating bull & bear markets.',
    },
  ];

  return (
    <div className="w-full bg-[#09090b] px-4 sm:px-6 py-5">
      <div className="max-w-[1440px] mx-auto space-y-5">

        {/* Clean Single-Row Index Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#1f1f24] scrollbar-none text-xs">
          {SECTORAL_INDICES.map((idx) => {
            const isSelected = idx.id === (data.indexId || 'NIFTY_50');
            return (
              <button
                key={idx.id}
                onClick={() => onSelectIndex(idx.id)}
                className={`px-3 py-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-[#27272a] text-white font-semibold'
                    : 'text-[#71717a] hover:text-[#e4e4e7]'
                }`}
              >
                {idx.name}
              </button>
            );
          })}
        </div>

        {/* 1. TOP METRICS: Advance / Decline & Relative Strength */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: Advance-Decline Ratio */}
          <div className="bg-[#111114] border border-[#1f1f24] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a1a1aa] font-medium">Advance / Decline</span>
              <span className="text-[#71717a]">{data.advanceDecline.sentiment}</span>
            </div>

            <div className="flex items-baseline justify-between font-mono">
              <div className="text-2xl font-semibold text-white">
                {data.advanceDecline.ratio.toFixed(2)}
                <span className="text-xs text-[#71717a] ml-0.5">:1</span>
              </div>
              <div className="text-xs text-[#a1a1aa]">
                <span className="text-[#22c55e]">{data.advanceDecline.advances} Adv</span>
                <span className="mx-1.5 text-[#3f3f46]">·</span>
                <span className="text-[#ef4444]">{data.advanceDecline.declines} Dec</span>
              </div>
            </div>

            <div className="h-1 w-full bg-[#1f1f24] overflow-hidden flex">
              <div
                style={{ width: `${(data.advanceDecline.advances / totalStocks) * 100}%` }}
                className="bg-[#22c55e] h-full"
              />
              <div
                style={{ width: `${(data.advanceDecline.declines / totalStocks) * 100}%` }}
                className="bg-[#ef4444] h-full"
              />
            </div>
          </div>

          {/* Card 2: Relative Sector Strength */}
          <div className="bg-[#111114] border border-[#1f1f24] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#a1a1aa] font-medium">Relative Strength</span>
              <span className="text-[#71717a]">{data.relativeStrength.status}</span>
            </div>

            <div className="flex items-baseline justify-between font-mono">
              <div className="text-2xl font-semibold text-white">
                {data.relativeStrength.score}
                <span className="text-xs text-[#71717a] ml-0.5">/100</span>
              </div>
              <div className={`text-xs font-medium ${data.relativeStrength.benchmarkDiffPercent >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                {data.relativeStrength.benchmarkDiffPercent >= 0 ? '+' : ''}
                {data.relativeStrength.benchmarkDiffPercent}% vs Benchmark
              </div>
            </div>

            <div className="h-1 w-full bg-[#1f1f24] overflow-hidden">
              <div
                style={{ width: `${data.relativeStrength.score}%` }}
                className={`h-full ${data.relativeStrength.score >= 50 ? 'bg-[#ff3b00]' : 'bg-[#52525b]'}`}
              />
            </div>
          </div>
        </div>

        {/* 2. MOVING AVERAGE PARTICIPATION TABLE */}
        <div className="bg-[#111114] border border-[#1f1f24] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1f1f24] flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-white">
              Moving Average Participation
            </h2>
            <span className="text-xs font-mono text-[#71717a]">
              {totalStocks} constituents
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs select-none">
              <thead>
                <tr className="border-b border-[#141420] bg-[#07070d] text-slate-400 text-[9px] uppercase font-pixel tracking-wider">
                  <th className="py-2 px-2.5 sm:px-3">EMA</th>
                  <th className="hidden sm:table-cell py-2 px-3">TIMEFRAME</th>
                  <th className="py-2 px-2 text-center">STOCKS</th>
                  <th className="py-2 px-2 text-center">BREADTH</th>
                  <th className="py-2 px-2.5 sm:px-3 text-right">LIST</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101018]">
                {emaRows.map((row) => {
                  const isExpanded = expandedEma === row.id;
                  const isBullish = row.metric.percentage >= 50;

                  return (
                    <React.Fragment key={row.id}>
                      <tr className="hover:bg-[#090910] transition-colors">
                        
                        {/* Moving Average Label */}
                        <td className="py-2 sm:py-2.5 px-2.5 sm:px-3 font-bold text-white">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-sm flex-shrink-0"
                              style={{ backgroundColor: row.color }}
                            />
                            <span className="font-pixel text-[10px] sm:text-xs">{row.label}</span>
                          </div>
                        </td>

                        {/* Category / Role (Hidden on tiny screens) */}
                        <td className="hidden sm:table-cell py-2 sm:py-2.5 px-3 text-slate-300 text-[11px]">
                          <div>{row.category}</div>
                        </td>

                        {/* Passing Count */}
                        <td className="py-2 sm:py-2.5 px-2 text-center text-slate-200 text-[11px] sm:text-xs font-bold">
                          {row.metric.count}<span className="text-slate-500 font-normal">/{totalStocks}</span>
                        </td>

                        {/* Percentage */}
                        <td className="py-2 sm:py-2.5 px-2 text-center">
                          <span
                            className={`font-pixel text-[10px] sm:text-xs px-2 py-0.5 rounded inline-block ${
                              isBullish
                                ? 'bg-neutral-800/50 text-white border border-white/20'
                                : 'bg-neutral-800/50 text-white border border-neutral-700/40'
                            }`}
                          >
                            {Math.round(row.metric.percentage)}%
                          </span>
                        </td>

                        {/* Constituent Expansion Button */}
                        <td className="py-2 sm:py-2.5 px-2.5 sm:px-3 text-right">
                          <button
                            onClick={() => setExpandedEma(isExpanded ? null : row.id)}
                            className="px-2 py-0.5 rounded bg-[#0a0a12] border border-[#1e1e2c] hover:border-white/20 text-slate-300 hover:text-white text-[9px] font-pixel transition-colors cursor-pointer"
                          >
                            {isExpanded ? 'HIDE' : `(${row.metric.bullishSymbols.length})`}
                          </button>
                        </td>

                      </tr>

                      {/* Expandable Constituent Ticker Tags */}
                      {isExpanded && (
                        <tr className="bg-[#07070b]">
                          <td colSpan={5} className="py-2.5 px-3 border-b border-[#14141f]">
                            <div className="space-y-1.5">
                              <div className="text-[9px] font-pixel text-white uppercase">
                                STOCKS ABOVE {row.label}:
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {row.metric.bullishSymbols.length > 0 ? (
                                  row.metric.bullishSymbols.map((sym) => (
                                    <span
                                      key={sym}
                                      className="px-1.5 py-0.5 rounded bg-[#0f0f18] border border-[#222234] text-slate-200 text-[10px] font-mono"
                                    >
                                      {sym}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-slate-500 text-[11px] italic">No stocks currently above {row.label}</span>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>

        {/* 3. HISTORICAL MARKET BREADTH */}
        <div className="space-y-4">
          <div className="bg-[#111114] border border-[#1f1f24] px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-white">
              Historical Breadth
            </span>

            <div className="flex items-center bg-[#09090b] border border-[#232329] p-0.5 text-xs">
              <button
                onClick={() => setHistoricalViewMode('HEATMAP')}
                className={`px-2.5 py-1 transition-colors cursor-pointer ${
                  historicalViewMode === 'HEATMAP'
                    ? 'bg-[#27272a] text-white font-medium'
                    : 'text-[#71717a] hover:text-white'
                }`}
              >
                Matrix
              </button>

              <button
                onClick={() => setHistoricalViewMode('CHART')}
                className={`px-2.5 py-1 transition-colors cursor-pointer ${
                  historicalViewMode === 'CHART'
                    ? 'bg-[#27272a] text-white font-medium'
                    : 'text-[#71717a] hover:text-white'
                }`}
              >
                Chart
              </button>

              <button
                onClick={() => setHistoricalViewMode('BOTH')}
                className={`hidden xs:inline-block px-2.5 py-1 transition-colors cursor-pointer ${
                  historicalViewMode === 'BOTH'
                    ? 'bg-[#27272a] text-white font-medium'
                    : 'text-[#71717a] hover:text-white'
                }`}
              >
                Both
              </button>
            </div>
          </div>

          {(historicalViewMode === 'HEATMAP' || historicalViewMode === 'BOTH') && (
            <div className="bg-[#111114] border border-[#1f1f24] p-4">
              <HistoricalBreadthHeatmap
                timeSeries={data.timeSeriesBreadth || []}
                timeframe={timeframe}
                onTimeframeChange={setTimeframe}
                indexName={data.indexName || currentIdxDef.name}
              />
            </div>
          )}

          {(historicalViewMode === 'CHART' || historicalViewMode === 'BOTH') && (
            <div className="bg-[#111114] border border-[#1f1f24] p-4 space-y-3">
              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 pb-2 border-b border-[#1f1f24]">
                <h3 className="text-[13px] font-semibold text-white">
                  Historical Breadth Trend
                </h3>

                {/* Timeframe & Line Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="flex items-center rounded-lg bg-[#000000] border border-[#1e1e2c] p-0.5 text-[9px] font-pixel">
                    <button
                      onClick={() => setTimeframe('3M')}
                      className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                        timeframe === '3M'
                          ? 'bg-neutral-800 text-white font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      3M
                    </button>
                    <button
                      onClick={() => setTimeframe('6M')}
                      className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                        timeframe === '6M'
                          ? 'bg-neutral-800 text-white font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      6M
                    </button>
                  </div>

                  <div className="flex items-center rounded-lg bg-[#000000] border border-[#1e1e2c] p-0.5 text-[8px] font-pixel overflow-x-auto">
                    {(['ALL', 'EMA20', 'EMA50', 'EMA200'] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setActiveLineFilter(filter)}
                        className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                          activeLineFilter === filter
                            ? 'bg-neutral-800 text-white font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={async () => {
                      const svg = (breadthChartContainerRef.current?.querySelector('svg.recharts-surface') ||
                        breadthChartContainerRef.current?.querySelector('svg')) as SVGSVGElement | null;
                      if (!svg || exportingJpeg) return;
                      setExportingJpeg(true);
                      try {
                        const dateSlug = new Date().toISOString().slice(0, 10);
                        const idxName = data.indexName || currentIdxDef.name;
                        const img = await renderSvgChartJpeg({
                          svgElement: svg,
                          title: `${idxName} · Historical Breadth Trend`,
                          subtitle: `Percentage of constituents above moving averages (${timeframe} · Filter: ${activeLineFilter})`,
                          legendItems: [
                            { label: 'EMA 9', color: '#ff3b00' },
                            { label: 'EMA 20', color: '#ffffff' },
                            { label: 'EMA 50', color: '#ff8800' },
                            { label: 'EMA 100', color: '#c084fc' },
                            { label: 'EMA 200', color: '#ff3b00' },
                          ],
                          filename: `atthemoney-breadth-chart-${idxName.toLowerCase().replace(/\s+/g, '-')}-${dateSlug}.jpg`,
                        });
                        setShareImage(img);
                      } finally {
                        setExportingJpeg(false);
                      }
                    }}
                    disabled={chartData.length === 0 || exportingJpeg}
                    className="px-2.5 py-1 text-[11px] font-medium border border-[#27272a] bg-[#09090b] text-[#d4d4d8] hover:text-[#ff3b00] hover:border-[#ff3b00]/60 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
                    title="Share Breadth Trend Chart as high-quality JPEG"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Share JPEG</span>
                  </button>
                </div>
              </div>

              {/* Chart Rendering Area */}
              <div ref={breadthChartContainerRef} className="h-56 sm:h-72 w-full pt-1">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                      <CartesianGrid stroke="#141420" strokeDasharray="3 3" vertical={false} />
                      
                      <XAxis
                        dataKey="date"
                        stroke="#475569"
                        tick={{ fill: '#64748b', fontSize: 9, fontFamily: 'Space Mono' }}
                        tickFormatter={(d: string) => {
                          if (!d) return '';
                          const parts = d.split('-');
                          return `${parts[1]}/${parts[2]}`;
                        }}
                        minTickGap={25}
                      />

                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 25, 50, 75, 100]}
                        stroke="#475569"
                        tick={{ fill: '#64748b', fontSize: 9, fontFamily: 'Space Mono' }}
                        tickFormatter={(val: number) => `${val}%`}
                      />

                      <ReferenceLine
                        y={50}
                        stroke="#334155"
                        strokeDasharray="4 4"
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#050507',
                          borderColor: '#1e1e2c',
                          borderRadius: '6px',
                          fontFamily: 'Space Mono',
                          fontSize: '10px',
                          color: '#f8fafc',
                        }}
                        labelFormatter={(label) => `Date: ${label}`}
                        formatter={(value: any, name: any) => [`${Math.round(Number(value))}%`, name]}
                      />

                      {(activeLineFilter === 'ALL' || activeLineFilter === 'EMA9') && (
                        <Line
                          type="monotone"
                          dataKey="aboveEma9Percent"
                          name="% > 9 EMA"
                          stroke="#ff3b00"
                          strokeWidth={1.5}
                          dot={false}
                        />
                      )}

                      {(activeLineFilter === 'ALL' || activeLineFilter === 'EMA20') && (
                        <Line
                          type="monotone"
                          dataKey="aboveEma20Percent"
                          name="% > 20 EMA"
                          stroke="#ffffff"
                          strokeWidth={1.5}
                          dot={false}
                        />
                      )}

                      {(activeLineFilter === 'ALL' || activeLineFilter === 'EMA50') && (
                        <Line
                          type="monotone"
                          dataKey="aboveEma50Percent"
                          name="% > 50 EMA"
                          stroke="#ff8800"
                          strokeWidth={2}
                          dot={false}
                        />
                      )}

                      {(activeLineFilter === 'ALL' || activeLineFilter === 'EMA100') && (
                        <Line
                          type="monotone"
                          dataKey="aboveEma100Percent"
                          name="% > 100 EMA"
                          stroke="#c084fc"
                          strokeWidth={1.5}
                          dot={false}
                        />
                      )}

                      {(activeLineFilter === 'ALL' || activeLineFilter === 'EMA200') && (
                        <Line
                          type="monotone"
                          dataKey="aboveEma200Percent"
                          name="% > 200 EMA"
                          stroke="#ff3b00"
                          strokeWidth={1.5}
                          dot={false}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                    Generating historical candle breadth series...
                  </div>
                )}
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center justify-center gap-3 text-[9px] font-mono text-slate-400 pt-1 border-t border-[#12121c]">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-neutral-600" />
                  <span>EMA 9</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[#ffffff]" />
                  <span>EMA 20</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-white" />
                  <span>EMA 50</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[#c084fc]" />
                  <span>EMA 100</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[#ff3b00]" />
                  <span>EMA 200</span>
                </span>
              </div>

            </div>
          )}

        </div>

        {/* 4. CONSTITUENT STOCKS TABLE & PERFORMANCE SCREENER */}
        {data.stocks && data.stocks.length > 0 && (
          <div className="pt-2">
            <StockTable
              stocks={data.stocks}
              indexName={data.indexName || currentIdxDef.name}
              activeFilter={activeStockFilter}
              onSelectFilter={setActiveStockFilter}
              selectedSector={selectedStockSector}
              onSelectSector={setSelectedStockSector}
              onSelectStock={(stock) => setSelectedStock(stock)}
            />
          </div>
        )}

        {/* 5. DETAILED STOCK ANALYSIS MODAL (CHART, EMAS & TECHNICALS) */}
        {selectedStock && (
          <StockDetailModal
            stock={selectedStock}
            onClose={() => setSelectedStock(null)}
          />
        )}

        <ShareImageModal image={shareImage} onClose={() => setShareImage(null)} />

      </div>
    </div>
  );
};
