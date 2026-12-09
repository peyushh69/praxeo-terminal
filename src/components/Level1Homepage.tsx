import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Search, Share2 } from 'lucide-react';
import { renderHomeMoversJpeg, type GeneratedShareImage } from '../utils/shareImage';
import { ShareImageModal } from './ShareImageModal';

export interface HomeMoverStock {
  symbol: string;
  ticker: string;
  name: string;
  sector: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  weekChangePercent: number;
  weekHigh: number;
  weekLow: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
}

interface HomeMoversResponse {
  topMovingToday: HomeMoverStock[];
  topDroppingToday: HomeMoverStock[];
  mostPerformingStock: HomeMoverStock | null;
  mostDroppingStock: HomeMoverStock | null;
  pennyStocksWeekly: HomeMoverStock[];
  lastUpdated: string;
  marketStatus: string;
}

interface Level1HomepageProps {
  onEnterBreadth?: () => void;
  onEnterRotation?: () => void;
  onEnterScatter?: () => void;
  onEnterNews?: () => void;
}

function formatIndianVolume(vol: number): string {
  if (!vol || isNaN(vol)) return '—';
  if (vol >= 10000000) return `${(vol / 10000000).toFixed(2)} Cr`;
  if (vol >= 100000) return `${(vol / 100000).toFixed(1)} L`;
  if (vol >= 1000) return `${(vol / 1000).toFixed(0)} K`;
  return vol.toString();
}

export const Level1Homepage: React.FC<Level1HomepageProps> = () => {
  const [data, setData] = useState<HomeMoversResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [pennySearch, setPennySearch] = useState<string>('');
  const [pennyPriceCap, setPennyPriceCap] = useState<number>(50);
  const [pennySort, setPennySort] = useState<'WEEK_MOVE' | 'WEEK_GAIN' | 'DAY_MOVE' | 'PRICE_ASC' | 'VOLUME'>('WEEK_MOVE');
  const [shareImage, setShareImage] = useState<GeneratedShareImage | null>(null);
  const [exportingJpeg, setExportingJpeg] = useState<boolean>(false);

  const fetchMovers = useCallback(async (force = false) => {
    if (!force) setLoading(true);
    try {
      const res = await axios.get(`/api/home-movers${force ? '?refresh=true' : ''}`, {
        timeout: 15000,
      });
      if (res.data?.success && res.data?.data) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load home movers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMovers(false);
    const interval = setInterval(() => fetchMovers(false), 60000);
    return () => clearInterval(interval);
  }, [fetchMovers]);

  const filteredPennyStocks = useMemo(() => {
    if (!data?.pennyStocksWeekly) return [];
    const q = pennySearch.trim().toUpperCase();

    return data.pennyStocksWeekly
      .filter((stock) => {
        if (stock.price <= 0 || stock.price > 50) return false;
        if (stock.price > pennyPriceCap) return false;
        if (!q) return true;
        return (
          stock.symbol.toUpperCase().includes(q) ||
          stock.name.toUpperCase().includes(q) ||
          stock.sector.toUpperCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (pennySort === 'WEEK_MOVE') return Math.abs(b.weekChangePercent) - Math.abs(a.weekChangePercent);
        if (pennySort === 'WEEK_GAIN') return b.weekChangePercent - a.weekChangePercent;
        if (pennySort === 'DAY_MOVE') return b.changePercent - a.changePercent;
        if (pennySort === 'PRICE_ASC') return a.price - b.price;
        return b.volume - a.volume;
      });
  }, [data, pennySearch, pennyPriceCap, pennySort]);

  const topGainers = data?.topMovingToday || [];
  const topLosers = data?.topDroppingToday || [];
  const mostPerforming = data?.mostPerformingStock || topGainers[0] || null;
  const mostDropping = data?.mostDroppingStock || topLosers[0] || null;

  const handleShareMovers = async (mode: 'GAINERS' | 'DECLINERS' | 'PENNY') => {
    if (exportingJpeg) return;
    const stocks =
      mode === 'GAINERS'
        ? topGainers
        : mode === 'DECLINERS'
        ? topLosers
        : filteredPennyStocks;
    if (stocks.length === 0) return;

    setExportingJpeg(true);
    try {
      const dateSlug = new Date().toISOString().slice(0, 10);
      const title =
        mode === 'GAINERS'
          ? 'Top Gainers'
          : mode === 'DECLINERS'
          ? 'Top Decliners'
          : `Penny Stocks · Weekly Movers (≤ ₹${pennyPriceCap})`;
      const subtitle =
        mode === 'GAINERS'
          ? 'Strongest intraday performers today'
          : mode === 'DECLINERS'
          ? 'Sharpest intraday decliners today'
          : `Active weekly movers priced at or below ₹${pennyPriceCap} (${filteredPennyStocks.length} stocks)`;

      const img = await renderHomeMoversJpeg({
        title,
        subtitle,
        mode,
        stocks,
        filename: `atthemoney-${mode.toLowerCase()}-${dateSlug}.jpg`,
      });
      setShareImage(img);
    } finally {
      setExportingJpeg(false);
    }
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
      {/* ROW 1: TOP GAINERS & TOP DECLINERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* LEFT: TOP GAINERS */}
        <section className="bg-[#111114] border border-[#1f1f24] flex flex-col">
          <div className="px-4 py-3 border-b border-[#1f1f24] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-white tracking-tight">
                Top Gainers
              </h2>
              <span className="text-[11px] text-[#71717a]">Today</span>
            </div>
            <button
              onClick={() => handleShareMovers('GAINERS')}
              disabled={topGainers.length === 0 || exportingJpeg}
              className="px-2 py-1 text-[11px] font-medium border border-[#232329] bg-[#09090b] text-[#a1a1aa] hover:text-[#ff3b00] hover:border-[#ff3b00]/60 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
              title="Share Top Gainers as JPEG"
            >
              <Share2 className="w-3 h-3" />
              <span>Share</span>
            </button>
          </div>

          {mostPerforming && (
            <div className="px-4 py-2.5 bg-[#0e1511] border-b border-[#1f1f24] border-l-2 border-l-[#22c55e] flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="text-[11px] font-mono text-[#22c55e] font-semibold">#1</span>
                <span className="text-xs font-semibold text-white shrink-0">{mostPerforming.symbol}</span>
                <span className="text-xs text-[#a1a1aa] truncate">{mostPerforming.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                <span className="text-white font-medium">
                  ₹{mostPerforming.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[#22c55e] font-semibold">
                  +{mostPerforming.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
          )}

          <div className="max-h-[340px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#111114] border-b border-[#1f1f24] text-[11px] text-[#71717a] font-medium z-10">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Symbol</th>
                  <th className="py-2.5 px-3 text-right font-medium">Price</th>
                  <th className="py-2.5 px-3 text-right font-medium">1D</th>
                  <th className="py-2.5 px-3 text-right hidden sm:table-cell font-medium">1W</th>
                  <th className="py-2.5 px-4 text-right hidden md:table-cell font-medium">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1f] text-xs">
                {loading && topGainers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#71717a]">
                      Loading gainers...
                    </td>
                  </tr>
                ) : (
                  topGainers.map((stock) => (
                    <tr key={stock.symbol} className="hover:bg-[#16161a] transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{stock.symbol}</div>
                        <div className="text-[11px] text-[#71717a] truncate max-w-[190px]">
                          {stock.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#f4f4f5]">
                        ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-[#22c55e]">
                        +{stock.changePercent.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono hidden sm:table-cell">
                        <span className={stock.weekChangePercent >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                          {stock.weekChangePercent >= 0 ? '+' : ''}
                          {stock.weekChangePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#71717a] hidden md:table-cell">
                        {formatIndianVolume(stock.volume)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* RIGHT: TOP DECLINERS */}
        <section className="bg-[#111114] border border-[#1f1f24] flex flex-col">
          <div className="px-4 py-3 border-b border-[#1f1f24] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-white tracking-tight">
                Top Decliners
              </h2>
              <span className="text-[11px] text-[#71717a]">Today</span>
            </div>
            <button
              onClick={() => handleShareMovers('DECLINERS')}
              disabled={topLosers.length === 0 || exportingJpeg}
              className="px-2 py-1 text-[11px] font-medium border border-[#232329] bg-[#09090b] text-[#a1a1aa] hover:text-[#ff3b00] hover:border-[#ff3b00]/60 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
              title="Share Top Decliners as JPEG"
            >
              <Share2 className="w-3 h-3" />
              <span>Share</span>
            </button>
          </div>

          {mostDropping && (
            <div className="px-4 py-2.5 bg-[#160f0f] border-b border-[#1f1f24] border-l-2 border-l-[#ef4444] flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="text-[11px] font-mono text-[#ef4444] font-semibold">#1</span>
                <span className="text-xs font-semibold text-white shrink-0">{mostDropping.symbol}</span>
                <span className="text-xs text-[#a1a1aa] truncate">{mostDropping.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                <span className="text-white font-medium">
                  ₹{mostDropping.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[#ef4444] font-semibold">
                  {mostDropping.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
          )}

          <div className="max-h-[340px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#111114] border-b border-[#1f1f24] text-[11px] text-[#71717a] font-medium z-10">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Symbol</th>
                  <th className="py-2.5 px-3 text-right font-medium">Price</th>
                  <th className="py-2.5 px-3 text-right font-medium">1D</th>
                  <th className="py-2.5 px-3 text-right hidden sm:table-cell font-medium">1W</th>
                  <th className="py-2.5 px-4 text-right hidden md:table-cell font-medium">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1f] text-xs">
                {loading && topLosers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#71717a]">
                      Loading decliners...
                    </td>
                  </tr>
                ) : (
                  topLosers.map((stock) => (
                    <tr key={stock.symbol} className="hover:bg-[#16161a] transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{stock.symbol}</div>
                        <div className="text-[11px] text-[#71717a] truncate max-w-[190px]">
                          {stock.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#f4f4f5]">
                        ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-[#ef4444]">
                        {stock.changePercent.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono hidden sm:table-cell">
                        <span className={stock.weekChangePercent >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                          {stock.weekChangePercent >= 0 ? '+' : ''}
                          {stock.weekChangePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#71717a] hidden md:table-cell">
                        {formatIndianVolume(stock.volume)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ROW 2: WIDE PENNY STOCKS PANEL (<= ₹50) */}
      <section className="w-full bg-[#111114] border border-[#1f1f24] flex flex-col">
        <div className="px-4 py-3 border-b border-[#1f1f24] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[13px] font-semibold text-white tracking-tight">
              Penny Stocks · Weekly Movers
            </h2>
            <span className="text-xs text-[#71717a] font-mono">
              ≤ ₹{pennyPriceCap} · {filteredPennyStocks.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Price Ceiling Segmented Filter */}
            <div className="flex items-center bg-[#09090b] border border-[#232329] p-0.5 text-[11px] font-mono">
              {[50, 25, 15, 10].map((cap) => (
                <button
                  key={cap}
                  onClick={() => setPennyPriceCap(cap)}
                  className={`px-2 py-1 transition-colors cursor-pointer ${
                    pennyPriceCap === cap
                      ? 'bg-[#27272a] text-white font-semibold'
                      : 'text-[#71717a] hover:text-[#e4e4e7]'
                  }`}
                >
                  ≤₹{cap}
                </button>
              ))}
            </div>

            {/* Clean Sort Selector */}
            <select
              value={pennySort}
              onChange={(e) => setPennySort(e.target.value as any)}
              className="bg-[#09090b] border border-[#232329] text-xs text-[#d4d4d8] px-2.5 py-1.5 focus:outline-none focus:border-[#3f3f46] cursor-pointer"
            >
              <option value="WEEK_MOVE">Sort: 1W Movement</option>
              <option value="WEEK_GAIN">Sort: 1W Gainers</option>
              <option value="DAY_MOVE">Sort: Today %</option>
              <option value="PRICE_ASC">Sort: Lowest Price</option>
              <option value="VOLUME">Sort: Volume</option>
            </select>

            {/* Compact Search */}
            <div className="flex items-center bg-[#09090b] border border-[#232329] focus-within:border-[#3f3f46] px-2.5 h-7">
              <Search className="w-3.5 h-3.5 text-[#71717a] mr-1.5" />
              <input
                type="text"
                value={pennySearch}
                onChange={(e) => setPennySearch(e.target.value)}
                placeholder="Filter symbol..."
                className="bg-transparent text-xs text-white placeholder-[#52525b] focus:outline-none w-28 sm:w-36"
              />
            </div>

            <button
              onClick={() => handleShareMovers('PENNY')}
              disabled={filteredPennyStocks.length === 0 || exportingJpeg}
              className="px-2.5 py-1 text-xs font-medium border border-[#232329] bg-[#09090b] text-[#a1a1aa] hover:text-[#ff3b00] hover:border-[#ff3b00]/60 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
              title="Share Penny Stocks box as JPEG"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share JPEG</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead className="bg-[#111114] border-b border-[#1f1f24] text-[11px] text-[#71717a] font-medium">
              <tr>
                <th className="py-2.5 px-4 font-medium">Symbol</th>
                <th className="py-2.5 px-3 font-medium">Sector</th>
                <th className="py-2.5 px-3 text-right font-medium">Price</th>
                <th className="py-2.5 px-3 text-right font-medium">1W Change</th>
                <th className="py-2.5 px-3 w-28 font-medium">Momentum</th>
                <th className="py-2.5 px-3 text-right font-medium">1D</th>
                <th className="py-2.5 px-3 text-right font-medium">1W Range</th>
                <th className="py-2.5 px-4 text-right font-medium">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1f] text-xs">
              {loading && filteredPennyStocks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#71717a]">
                    Loading penny stocks under ₹50...
                  </td>
                </tr>
              ) : filteredPennyStocks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#71717a]">
                    No stocks match the current filter.
                  </td>
                </tr>
              ) : (
                filteredPennyStocks.map((stock) => {
                  const isWeekUp = stock.weekChangePercent >= 0;
                  const isDayUp = stock.changePercent >= 0;
                  const barWidth = Math.min(100, Math.round(Math.abs(stock.weekChangePercent) * 4));

                  return (
                    <tr key={stock.symbol} className="hover:bg-[#16161a] transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{stock.symbol}</div>
                        <div className="text-[11px] text-[#71717a] truncate max-w-[210px]">
                          {stock.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#a1a1aa]">{stock.sector}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-[#ff3b00]">
                        ₹{stock.price.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold ${
                          isWeekUp ? 'text-[#22c55e]' : 'text-[#ef4444]'
                        }`}
                      >
                        {isWeekUp ? '+' : ''}
                        {stock.weekChangePercent.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="w-24 h-1 bg-[#1f1f24]">
                          <div
                            className={`h-full ${isWeekUp ? 'bg-[#22c55e]' : 'bg-[#ef4444]'}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          isDayUp ? 'text-[#22c55e]' : 'text-[#ef4444]'
                        }`}
                      >
                        {isDayUp ? '+' : ''}
                        {stock.changePercent.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#71717a]">
                        {stock.weekLow.toFixed(2)} – {stock.weekHigh.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#a1a1aa]">
                        {formatIndianVolume(stock.volume)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ShareImageModal image={shareImage} onClose={() => setShareImage(null)} />
    </div>
  );
};
