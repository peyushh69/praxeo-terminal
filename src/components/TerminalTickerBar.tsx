import React, { useState, useEffect } from 'react';
import axios from 'axios';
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
      } catch {
        // Fallback baseline
      }
    };

    fetchTickers();
    const interval = setInterval(fetchTickers, 20000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const defaultItems: IndexTickerItem[] = [
    { symbol: 'NIFTY 50', name: 'NIFTY 50', price: 24175.65, change: 84.8, changePercent: 0.35, isUp: true },
    { symbol: 'BANK NIFTY', name: 'NIFTY BANK', price: 57496.3, change: -13.65, changePercent: -0.02, isUp: false },
    { symbol: 'SENSEX', name: 'BSE SENSEX', price: 77264.51, change: 330.91, changePercent: 0.43, isUp: true },
    { symbol: 'INDIA VIX', name: 'INDIA VIX', price: 10.68, change: -0.39, changePercent: -3.5, isUp: false },
    { symbol: 'NIFTY IT', name: 'NIFTY IT', price: 42110.25, change: 310.45, changePercent: 0.74, isUp: true },
    { symbol: 'MIDCAP 100', name: 'NIFTY MIDCAP 100', price: 20197.3, change: 48.2, changePercent: 0.24, isUp: true },
    { symbol: 'NIFTY 500', name: 'NIFTY 500', price: 23254.15, change: 65.4, changePercent: 0.28, isUp: true },
    { symbol: 'S&P 500', name: 'S&P 500', price: 5634.5, change: 25.4, changePercent: 0.45, isUp: true },
    { symbol: 'NASDAQ', name: 'NASDAQ 100', price: 19820.1, change: 162.3, changePercent: 0.82, isUp: true },
    { symbol: 'GOLD', name: 'GOLD COMEX', price: 2510.8, change: -7.5, changePercent: -0.3, isUp: false },
  ];

  const items = tickerData?.tickersList || defaultItems;

  const renderTickerItem = (item: IndexTickerItem, idx: number, keyPrefix: string) => {
    const isPos = item.change >= 0;

    return (
      <span key={`${keyPrefix}-${item.symbol}-${idx}`} className="inline-flex items-center px-4 font-mono text-[11px]">
        <span className="text-[#a1a1aa] font-medium tracking-wide">{item.symbol}</span>
        <span className="ml-2 text-[#f4f4f5] font-medium">
          {item.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className={`ml-1.5 font-medium ${isPos ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
          {isPos ? '+' : ''}{item.changePercent.toFixed(2)}%
        </span>
        <span className="ml-4 text-[#27272a]">·</span>
      </span>
    );
  };

  return (
    <div className="w-full bg-[#0d0d10] border-b border-[#1f1f24] h-7 flex items-center overflow-hidden shrink-0 select-none">
      <div className="animate-ticker-marquee flex items-center">
        {items.map((item, idx) => renderTickerItem(item, idx, 'a'))}
        {items.map((item, idx) => renderTickerItem(item, idx, 'b'))}
      </div>
    </div>
  );
};
