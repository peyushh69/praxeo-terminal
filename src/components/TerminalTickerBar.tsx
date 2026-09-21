import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, TrendingDown } from 'lucide-react';
import type { MarketTickerResponse, IndexTickerItem } from '../types';

export const TerminalTickerBar: React.FC = () => {
  const [tickerData, setTickerData] = useState<MarketTickerResponse | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchTickers = async () => {
      try {
        const res = await axios.get('/api/ticker', { timeout: 8000 });
        if (isMounted && res.data?.success && res.data?.data) {
          setTickerData(res.data.data);
        }
      } catch (err) {
        // Fallback baseline
      }
    };

    fetchTickers();
    const interval = setInterval(fetchTickers, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const defaultItems: IndexTickerItem[] = [
    { symbol: 'NIFTY 50', name: 'NIFTY 50', price: 24175.65, change: 84.80, changePercent: 0.35, isUp: true },
    { symbol: 'BANK NIFTY', name: 'NIFTY BANK', price: 57496.30, change: -13.65, changePercent: -0.02, isUp: false },
    { symbol: 'SENSEX', name: 'BSE SENSEX', price: 77264.51, change: 330.91, changePercent: 0.43, isUp: true },
    { symbol: 'INDIA VIX', name: 'INDIA VIX', price: 10.68, change: -0.39, changePercent: -3.50, isUp: false },
    { symbol: 'SPX', name: 'S&P 500', price: 5634.50, change: 25.40, changePercent: 0.45, isUp: true },
    { symbol: 'NDX', name: 'NASDAQ 100', price: 19820.10, change: 162.30, changePercent: 0.82, isUp: true },
    { symbol: 'NIFTY IT', name: 'NIFTY IT', price: 42110.25, change: 310.45, changePercent: 0.74, isUp: true },
    { symbol: 'US10Y', name: 'US 10-YEAR', price: 4.28, change: -0.04, changePercent: -0.92, isUp: false },
    { symbol: 'BTC', name: 'BITCOIN', price: 64250.00, change: 760.00, changePercent: 1.20, isUp: true },
    { symbol: 'GOLD', name: 'GOLD COMEX', price: 2510.80, change: -7.50, changePercent: -0.30, isUp: false },
    { symbol: 'NIFTY MIDCAP', name: 'NIFTY MIDCAP 100', price: 20197.30, change: 48.20, changePercent: 0.24, isUp: true },
    { symbol: 'NIFTY 500', name: 'NIFTY 500', price: 23254.15, change: 65.40, changePercent: 0.28, isUp: true },
  ];

  const items = tickerData?.tickersList || defaultItems;

  const renderTickerBadge = (item: IndexTickerItem, idx: number, keyPrefix: string) => {
    const isPos = item.change >= 0;
    const isVix = item.symbol.includes('VIX');

    return (
      <span key={`${keyPrefix}-${item.symbol}-${idx}`} className="inline-flex items-center px-3">
        <span className="text-[#00ffff] font-semibold">{item.symbol}</span>
        <span className="ml-1.5 font-bold text-[#e3e2e2] tabular-nums">
          {isVix ? item.price.toFixed(2) : `₹${item.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        </span>
        <span className={`ml-1.5 inline-flex items-center gap-0.5 font-bold ${isPos ? 'text-[#00ff00]' : 'text-[#ff3b30]'}`}>
          {isPos ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
          {isPos ? '+' : ''}{item.changePercent.toFixed(2)}%
        </span>
        <span className="ml-3 text-[#333333]">|</span>
      </span>
    );
  };

  return (
    <div className="w-full bg-[#0d0e0f] border-b border-[#333333] text-[11px] font-mono h-6 flex items-center overflow-hidden shrink-0 select-none">
      <div className="animate-ticker-marquee flex items-center">
        {items.map((item, idx) => renderTickerBadge(item, idx, 'a'))}
        {items.map((item, idx) => renderTickerBadge(item, idx, 'b'))}
        {items.map((item, idx) => renderTickerBadge(item, idx, 'c'))}
      </div>
    </div>
  );
};
