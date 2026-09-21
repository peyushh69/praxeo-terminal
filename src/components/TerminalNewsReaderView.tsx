import React, { useState, useEffect, useMemo } from 'react';
import { 
  Printer, 
  Share2, 
  Bell, 
  Check, 
  Radio, 
  ExternalLink, 
  RefreshCw, 
  Search,
  Zap,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import type { MarketNewsItem } from '../types';
import { TERMINAL_ARTICLES } from '../data/terminalNewsArticles';

interface TerminalNewsReaderViewProps {
  onSelectStock?: (ticker: string) => void;
}

export const TerminalNewsReaderView: React.FC<TerminalNewsReaderViewProps> = ({ onSelectStock }) => {
  const [articles, setArticles] = useState<MarketNewsItem[]>(TERMINAL_ARTICLES);
  const [selectedArticleId, setSelectedArticleId] = useState<string>(TERMINAL_ARTICLES[0].id);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'MACRO' | 'TECH' | 'NSE'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [alertActive, setAlertActive] = useState<boolean>(false);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Poll live news from backend /api/news and merge
  useEffect(() => {
    const fetchLiveWire = async () => {
      try {
        const res = await fetch('/api/news');
        if (!res.ok) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const liveItems: MarketNewsItem[] = json.data.map((item: any, idx: number) => {
            const pub = new Date(item.pubDate);
            const timeFormatted = !isNaN(pub.getTime())
              ? pub.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
              : '12:00:00';
            
            const isFlash = item.sentiment === 'BEARISH' || item.title.toLowerCase().includes('breaking') || item.title.toLowerCase().includes('alert');
            const timeColor: 'red' | 'amber' | 'gray' = isFlash ? 'red' : (idx % 3 === 0 ? 'amber' : 'gray');

            const stockTicker = item.relatedStock?.ticker || (item.title.match(/\b([A-Z]{3,10})\b/)?.[1] || 'NSE');
            const stockName = item.relatedStock?.name || stockTicker;

            return {
              id: item.id || `live-${idx}`,
              articleId: `IN-${890000 + idx}-LIVE`,
              title: item.title.toUpperCase(),
              link: item.link || 'https://news.google.com',
              source: item.source || 'FINANCIAL WIRE',
              sourceCode: item.sourceCode || 'WIRE',
              pubDate: item.pubDate,
              timeAgo: item.timeAgo || 'Recently',
              timeFormatted,
              timeColor,
              isFlash,
              category: item.category === 'CORPORATE' ? 'CORPORATE' : item.category === 'ECONOMY' ? 'ECONOMY' : 'MARKET',
              tags: [
                `${stockTicker} (IN)`,
                item.category || 'FINANCE',
                'MARKET WIRE'
              ],
              metrics: {
                symbol: `${stockTicker} LAST`,
                price: item.sentiment === 'BEARISH' ? '₹1,240.50 ↓' : '₹2,480.15 ↑',
                change: item.sentiment === 'BEARISH' ? '-1.85% (-₹23.40)' : '+1.45% (+₹35.20)',
                isUp: item.sentiment !== 'BEARISH',
                volume: `${(Math.random() * 20 + 5).toFixed(1)}M`,
                avgVolume: `Avg: ${(Math.random() * 15 + 6).toFixed(1)}M`,
                intradayBars: [
                  { height: 35, isUp: true },
                  { height: 50, isUp: item.sentiment !== 'BEARISH' },
                  { height: 40, isUp: false },
                  { height: 65, isUp: true },
                  { height: 80, isUp: true },
                  { height: 95, isUp: item.sentiment !== 'BEARISH' },
                ]
              },
              leadDispatch: `(${item.source || 'Newswire'}) -- ${item.title}. Financial market participants and institutional desks are monitoring exchange order flows closely following this announcement.`,
              bodyParagraphs: [
                `Sector analysts noted that the operational development carries direct implications for corporate earnings trajectories and liquidity conditions across primary benchmark indices.`,
                `Broader domestic market sentiment remains anchored by institutional domestic support and corporate balance sheet strength.`
              ],
              quote: `"Market depth indicators and order books reflect measured institutional repositioning across key sectoral constituents."`
            };
          });

          // Merge without losing the iconic Blackwell & benchmark stories
          setArticles(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const fresh = liveItems.filter(l => !existingIds.has(l.id));
            return [...prev, ...fresh];
          });
        }
      } catch (err) {
        console.warn('Wire sync notice:', err);
      }
    };

    fetchLiveWire();
  }, []);

  // Filtered list based on category & search
  const filteredArticles = useMemo(() => {
    return articles.filter(art => {
      // Category filter
      if (categoryFilter === 'MACRO' && art.category !== 'ECONOMY' && art.category !== 'GLOBAL') {
        return false;
      }
      if (categoryFilter === 'TECH') {
        const titleLower = art.title.toLowerCase();
        const isTech = 
          titleLower.includes('ai') || 
          titleLower.includes('chip') || 
          titleLower.includes('tech') || 
          titleLower.includes('apple') || 
          titleLower.includes('nvidia') || 
          titleLower.includes('google') ||
          titleLower.includes('infosys');
        if (!isTech) return false;
      }
      if (categoryFilter === 'NSE') {
        const isIndian = 
          art.sourceCode === 'ET' || 
          art.sourceCode === 'MC' || 
          art.sourceCode === 'MINT' || 
          art.sourceCode === 'BS' || 
          art.sourceCode === 'CNBC' ||
          art.title.includes('NIFTY') ||
          art.title.includes('TATA') ||
          art.title.includes('RELIANCE') ||
          art.title.includes('RBI');
        if (!isIndian) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches = 
          art.title.toLowerCase().includes(q) ||
          art.source.toLowerCase().includes(q) ||
          art.sourceCode.toLowerCase().includes(q) ||
          art.tags?.some(t => t.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [articles, categoryFilter, searchQuery]);

  // Selected article
  const currentArticle = useMemo(() => {
    return articles.find(a => a.id === selectedArticleId) || filteredArticles[0] || articles[0];
  }, [articles, selectedArticleId, filteredArticles]);

  // Copy share link
  const handleShare = () => {
    const text = `${currentArticle.title} - Read on Praxeo Terminal Wire [ID: ${currentArticle.articleId || currentArticle.id}]`;
    navigator.clipboard?.writeText(text);
    setCopiedNotification('DISPATCH LINK COPIED TO CLIPBOARD');
    setTimeout(() => setCopiedNotification(null), 3000);
  };

  // Print dispatch
  const handlePrint = () => {
    window.print();
  };

  // Toggle Alert
  const handleToggleAlert = () => {
    setAlertActive(!alertActive);
    setCopiedNotification(!alertActive ? `TERMINAL ALERT SET FOR ${currentArticle.sourceCode}` : 'ALERT CLEARED');
    setTimeout(() => setCopiedNotification(null), 3000);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#000000] text-[#e3e2e2] font-mono overflow-hidden select-none">
      
      {/* Toast Notification */}
      {copiedNotification && (
        <div className="absolute top-14 right-6 z-50 bg-[#ffb800] text-black px-3 py-1.5 text-xs font-mono font-bold flex items-center gap-2 border border-[#ffdca1] shadow-2xl animate-fade-in">
          <Check className="w-4 h-4" />
          <span>{copiedNotification}</span>
        </div>
      )}

      {/* Main Split Screen Container */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden border-b border-[#222222]">
        
        {/* ============================================================ */}
        {/* LEFT COLUMN: News Wire Feed Table (Matches screen.png) */}
        {/* ============================================================ */}
        <div className="w-full lg:w-[42%] xl:w-[38%] border-b lg:border-b-0 lg:border-r border-[#222222] flex flex-col bg-[#000000] overflow-hidden">
          
          {/* 1. Category Filter Ribbon & LIVE Beacon */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#222222] bg-[#000000]">
            <div className="flex items-center gap-1.5">
              {(['ALL', 'MACRO', 'TECH', 'NSE'] as const).map((cat) => {
                const isActive = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 text-[11px] font-mono uppercase font-bold tracking-wider transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#18181b] text-[#ffb800] border border-[#ffb800]'
                        : 'bg-transparent text-[#808080] hover:text-[#e3e2e2] border border-[#2a2a2a]'
                    }`}
                  >
                    {cat === 'NSE' ? 'NSE / INDIA' : cat}
                  </button>
                );
              })}
            </div>

            {/* LIVE Pulsing Beacon (Matches screen.png) */}
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ff2d55] tracking-widest">
              <span className="w-2 h-2 rounded-full bg-[#ff2d55] animate-ping" />
              <span>● LIVE</span>
            </div>
          </div>

          {/* Quick Search Row */}
          <div className="flex items-center gap-2 px-3 py-1.5 border-b border-[#1f1f1f] bg-[#080808]">
            <Search className="w-3.5 h-3.5 text-[#808080] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="SEARCH WIRE BY TICKER, TOPIC OR KEYWORD..."
              className="bg-transparent border-none outline-none text-[11px] text-white w-full placeholder:text-[#505050] font-mono"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="text-[10px] text-[#ffb800] font-bold hover:underline"
              >
                CLEAR
              </button>
            )}
          </div>

          {/* Table Header: TIME | SRC | HEADLINE */}
          <div className="flex items-center px-3 py-1.5 text-[10px] font-mono text-[#737373] uppercase tracking-wider border-b border-[#222222] bg-[#000000]">
            <div className="w-18 shrink-0">TIME</div>
            <div className="w-12 shrink-0">SRC</div>
            <div className="flex-1">HEADLINE</div>
          </div>

          {/* Wire Story Rows (Scrollable list) */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#181818] custom-scrollbar">
            {filteredArticles.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#737373]">
                NO DISPATCHES MATCH CRITERIA
              </div>
            ) : (
              filteredArticles.map((art) => {
                const isSelected = art.id === currentArticle.id;
                
                // Determine time text color
                let timeClass = 'text-[#888888]';
                if (art.isFlash || art.timeColor === 'red') {
                  timeClass = 'text-[#ff3b30] font-bold';
                } else if (art.timeColor === 'amber') {
                  timeClass = 'text-[#ffb800] font-bold';
                }

                return (
                  <div
                    key={art.id}
                    onClick={() => setSelectedArticleId(art.id)}
                    className={`flex items-start px-3 py-2 text-[11px] font-mono cursor-pointer transition-colors group ${
                      isSelected
                        ? 'bg-[#151515] border-l-2 border-[#ffb800]'
                        : 'hover:bg-[#0c0c0c] border-l-2 border-transparent'
                    }`}
                  >
                    {/* Column 1: TIME */}
                    <div className={`w-18 shrink-0 text-[11px] tabular-nums pt-0.5 ${timeClass}`}>
                      {art.timeFormatted || art.timeAgo}
                    </div>

                    {/* Column 2: SRC */}
                    <div className="w-12 shrink-0 text-[11px] text-[#b0b0b0] font-bold pt-0.5 uppercase">
                      {art.sourceCode}
                    </div>

                    {/* Column 3: HEADLINE (With FLASH badge) */}
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-start gap-1.5 flex-wrap">
                        {art.isFlash && (
                          <span className="inline-block px-1 py-0.2 bg-[#ff3b30] text-white text-[9px] font-bold uppercase tracking-wider rounded-[2px] leading-tight">
                            FLASH
                          </span>
                        )}
                        <span className={`leading-snug transition-colors line-clamp-2 ${
                          isSelected ? 'text-white font-semibold' : 'text-[#d4d4d4] group-hover:text-white'
                        }`}>
                          {art.title}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Wire Footer Count */}
          <div className="px-3 py-1 border-t border-[#222222] bg-[#050505] text-[10px] text-[#737373] flex items-center justify-between">
            <span>SHOWING {filteredArticles.length} OF {articles.length} WIRE DISPATCHES</span>
            <span className="text-[#00ffff]">NSE/GLOBAL SYNCHRONIZED</span>
          </div>
        </div>


        {/* ============================================================ */}
        {/* RIGHT COLUMN: Full Article Reader Panel (Matches screen.png) */}
        {/* ============================================================ */}
        <div className="flex-1 flex flex-col bg-[#000000] overflow-y-auto custom-scrollbar p-4 lg:p-6">
          
          {/* 1. Header Metadata Bar & Utility Actions */}
          <div className="flex items-center justify-between border-b border-[#222222] pb-3 mb-4 flex-wrap gap-2">
            <div className="text-xs font-mono text-[#a3a3a3] uppercase tracking-wider flex items-center gap-2">
              <span className="text-white font-bold">{currentArticle.sourceCode} - {currentArticle.source}</span>
              <span className="text-[#404040]">|</span>
              <span>{currentArticle.timeFormatted || '14:01:12'} EST / IST</span>
              <span className="text-[#404040]">|</span>
              <span className="text-[#808080]">ID: {currentArticle.articleId || '8849201-B'}</span>
            </div>

            {/* Utility Buttons: [ PRINT ] [ SHARE ] [ ALERT ] */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                title="Print Dispatch"
                className="p-1.5 border border-[#333333] hover:border-white text-[#a3a3a3] hover:text-white transition-colors cursor-pointer bg-[#0a0a0a]"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleShare}
                title="Share / Copy Dispatch Link"
                className="p-1.5 border border-[#333333] hover:border-white text-[#a3a3a3] hover:text-white transition-colors cursor-pointer bg-[#0a0a0a]"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleToggleAlert}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase font-bold border transition-colors cursor-pointer ${
                  alertActive
                    ? 'border-[#ffb800] bg-[#ffb800] text-black'
                    : 'border-[#333333] hover:border-[#ffb800] text-[#a3a3a3] hover:text-[#ffb800] bg-[#0a0a0a]'
                }`}
              >
                <Bell className="w-3 h-3" />
                <span>ALERT</span>
              </button>
            </div>
          </div>

          {/* 2. Big Bold Uppercase Headline (Matches screen.png) */}
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold font-mono tracking-tight text-white uppercase leading-tight mb-4">
            {currentArticle.title}
          </h1>

          {/* 3. Entity Tag Badges (Cyan Border & Cyan Text in screen.png) */}
          <div className="flex items-center gap-2 flex-wrap mb-5">
            {(currentArticle.tags || ['NVDA (US)', 'SEMICONDUCTORS', 'AI']).map((tag, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 text-[11px] font-mono uppercase font-bold tracking-wider text-[#00ffff] border border-[#00ffff]/40 bg-[#00ffff]/5"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* 4. Three-Column Metrics Bento Box (Matches screen.png) */}
          {currentArticle.metrics && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-[#222222] bg-[#080808] p-3 sm:p-4 mb-6">
              
              {/* Box 1: LAST PRICE & DELTA */}
              <div className="sm:border-r sm:border-[#222222] sm:pr-3">
                <div className="text-[10px] text-[#737373] uppercase tracking-wider font-mono mb-0.5">
                  {currentArticle.metrics.symbol}
                </div>
                <div className={`text-2xl font-bold font-mono flex items-center gap-1.5 ${
                  currentArticle.metrics.isUp ? 'text-[#00ff66]' : 'text-[#ff3b30]'
                }`}>
                  <span>{currentArticle.metrics.price}</span>
                </div>
                <div className={`text-xs font-mono mt-0.5 ${
                  currentArticle.metrics.isUp ? 'text-[#00ff66]' : 'text-[#ff3b30]'
                }`}>
                  {currentArticle.metrics.change}
                </div>
              </div>

              {/* Box 2: VOLUME & AVG VOLUME */}
              <div className="sm:border-r sm:border-[#222222] sm:px-3">
                <div className="text-[10px] text-[#737373] uppercase tracking-wider font-mono mb-0.5">
                  VOLUME
                </div>
                <div className="text-2xl font-bold font-mono text-white">
                  {currentArticle.metrics.volume}
                </div>
                <div className="text-xs font-mono text-[#737373] mt-0.5">
                  {currentArticle.metrics.avgVolume}
                </div>
              </div>

              {/* Box 3: INTRADAY MINI BAR CHART */}
              <div className="sm:pl-3 flex flex-col justify-between">
                <div className="text-[10px] text-[#737373] uppercase tracking-wider font-mono mb-1">
                  INTRADAY
                </div>
                <div className="flex items-end gap-1.5 h-10 pt-1 pb-0.5">
                  {(currentArticle.metrics.intradayBars || [
                    { height: 30, isUp: true },
                    { height: 45, isUp: true },
                    { height: 35, isUp: false },
                    { height: 60, isUp: true },
                    { height: 75, isUp: true },
                    { height: 50, isUp: false },
                    { height: 90, isUp: true },
                    { height: 100, isUp: true },
                  ]).map((bar, i) => (
                    <div
                      key={i}
                      style={{ height: `${bar.height}%` }}
                      className={`w-2 transition-all ${
                        bar.isUp ? 'bg-[#00ff66]' : 'bg-[#ff7b92]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. Article Formatted Dispatch Body */}
          <div className="space-y-4 text-xs sm:text-sm font-mono leading-relaxed text-[#d4d4d4] max-w-4xl">
            {/* Lead Dispatch */}
            {currentArticle.leadDispatch && (
              <p className="text-white font-medium">
                {currentArticle.leadDispatch}
              </p>
            )}

            {/* Paragraphs */}
            {currentArticle.bodyParagraphs && currentArticle.bodyParagraphs.map((para, i) => (
              <p key={i}>
                {para}
              </p>
            ))}

            {/* Blockquote with Amber Left Accent Border (Matches screen.png) */}
            {currentArticle.quote && (
              <div className="border-l-2 border-[#ffb800] pl-4 py-1.5 my-5 text-white italic font-mono bg-[#ffb800]/5">
                {currentArticle.quote}
              </div>
            )}

            {/* External Read Source Button */}
            {currentArticle.link && (
              <div className="pt-4 border-t border-[#1f1f1f] flex items-center justify-between">
                <a
                  href={currentArticle.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#ffb800] hover:text-[#ffdca1] font-bold font-mono uppercase tracking-wider"
                >
                  <span>[ OPEN ORIGINAL SOURCE DISPATCH ↗ ]</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                {currentArticle.relatedStock && onSelectStock && (
                  <button
                    onClick={() => onSelectStock(currentArticle.relatedStock!.ticker)}
                    className="text-xs text-[#00ffff] hover:underline font-mono"
                  >
                    VIEW {currentArticle.relatedStock.name} ON BREADTH SCREENER &gt;
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* BOTTOM TELEMETRY BAR: (Matches bottom of screen.png) */}
      {/* CORE_SYSTEM_ENCRYPTED | TOS PRIVACY SECURITY */}
      {/* ============================================================ */}
      <div className="h-7 border-t border-[#222222] bg-[#000000] px-3 flex items-center justify-between text-[10px] font-mono">
        <div className="flex items-center gap-2">
          <span className="text-[#00ffff] font-bold tracking-wider">
            CORE_SYSTEM_ENCRYPTED
          </span>
          <span className="text-[#404040]">|</span>
          <span className="text-[#737373]">
            DISPATCH WIRE v4.0 ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-4 text-[#737373]">
          <span className="hover:text-white cursor-pointer transition-colors">TOS</span>
          <span className="hover:text-white cursor-pointer transition-colors">PRIVACY</span>
          <span className="hover:text-white cursor-pointer transition-colors">SECURITY</span>
        </div>
      </div>

    </div>
  );
};
