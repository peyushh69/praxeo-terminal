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
    <div className="flex-1 flex flex-col bg-[#09090b] text-[#f4f4f5] overflow-hidden">
      {copiedNotification && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#f4f4f5] text-[#09090b] px-3.5 py-2 text-xs font-semibold flex items-center gap-2 shadow-xl">
          <Check className="w-3.5 h-3.5" />
          <span>{copiedNotification}</span>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* LEFT COLUMN: Clean Wire Feed */}
        <div className="w-full lg:w-[40%] xl:w-[36%] border-b lg:border-b-0 lg:border-r border-[#1f1f24] flex flex-col bg-[#0c0c0f] overflow-hidden">
          {/* Category Filter Bar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1f1f24]">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'NSE', label: 'India' },
                  { id: 'MACRO', label: 'Macro' },
                  { id: 'TECH', label: 'Tech' },
                ] as const
              ).map((cat) => {
                const isActive = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#27272a] text-white'
                        : 'text-[#71717a] hover:text-[#e4e4e7]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center bg-[#09090b] border border-[#232329] px-2 h-7">
              <Search className="w-3 h-3 text-[#71717a] mr-1.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="bg-transparent outline-none text-xs text-white w-24 sm:w-32 placeholder:text-[#52525b]"
              />
            </div>
          </div>

          {/* Wire Story Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#1a1a1f]">
            {filteredArticles.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#71717a]">
                No headlines match your filter.
              </div>
            ) : (
              filteredArticles.map((art) => {
                const isSelected = art.id === currentArticle.id;

                return (
                  <div
                    key={art.id}
                    onClick={() => setSelectedArticleId(art.id)}
                    className={`px-4 py-3 cursor-pointer transition-colors border-l-2 ${
                      isSelected
                        ? 'bg-[#16161b] border-l-[#f59e0b]'
                        : 'hover:bg-[#121216] border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-[11px] text-[#71717a] font-mono mb-1">
                      <span className={art.isFlash ? 'text-[#f59e0b] font-semibold' : ''}>
                        {art.timeFormatted || art.timeAgo}
                      </span>
                      <span>·</span>
                      <span className="uppercase">{art.sourceCode}</span>
                    </div>
                    <p
                      className={`text-xs leading-snug line-clamp-2 ${
                        isSelected ? 'text-white font-medium' : 'text-[#d4d4d8]'
                      }`}
                    >
                      {art.title}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Editorial Article Reader */}
        <div className="flex-1 flex flex-col bg-[#09090b] overflow-y-auto p-6 sm:p-8 lg:p-10">
          <div className="max-w-3xl w-full space-y-5">
            {/* Quiet Metadata Header */}
            <div className="flex items-center justify-between border-b border-[#1f1f24] pb-3 gap-2">
              <div className="text-xs text-[#a1a1aa] flex items-center gap-2 flex-wrap">
                <span className="text-white font-medium">{currentArticle.source}</span>
                <span className="text-[#52525b]">·</span>
                <span className="font-mono text-[#71717a]">{currentArticle.timeFormatted || currentArticle.timeAgo}</span>
                {currentArticle.tags && currentArticle.tags.length > 0 && (
                  <>
                    <span className="text-[#52525b]">·</span>
                    <span className="text-[#71717a]">{currentArticle.tags.join(' · ')}</span>
                  </>
                )}
              </div>

              <button
                onClick={handleShare}
                title="Copy headline"
                className="p-1.5 text-[#71717a] hover:text-white transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Clean Editorial Headline */}
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white leading-snug">
              {currentArticle.title}
            </h1>

            {/* Compact Market Context Strip */}
            {currentArticle.metrics && (
              <div className="flex flex-wrap items-center gap-6 py-3 px-4 bg-[#111114] border border-[#1f1f24] font-mono text-xs">
                <div>
                  <span className="text-[#71717a] mr-2">{currentArticle.metrics.symbol}</span>
                  <span className="text-white font-semibold">{currentArticle.metrics.price}</span>
                  <span
                    className={`ml-2 ${
                      currentArticle.metrics.isUp ? 'text-[#22c55e]' : 'text-[#ef4444]'
                    }`}
                  >
                    {currentArticle.metrics.change}
                  </span>
                </div>
                <div className="text-[#71717a]">
                  Vol <span className="text-[#d4d4d8]">{currentArticle.metrics.volume}</span>
                </div>
              </div>
            )}

            {/* Readable Editorial Body */}
            <div className="space-y-4 text-sm leading-relaxed text-[#d4d4d8]">
              {currentArticle.leadDispatch && (
                <p className="text-[#f4f4f5] font-medium leading-relaxed">
                  {currentArticle.leadDispatch}
                </p>
              )}

              {currentArticle.bodyParagraphs &&
                currentArticle.bodyParagraphs.map((para, i) => (
                  <p key={i} className="text-[#a1a1aa] leading-relaxed">
                    {para}
                  </p>
                ))}

              {currentArticle.quote && (
                <blockquote className="border-l-2 border-[#f59e0b] pl-4 py-1 my-4 text-[#e4e4e7] italic">
                  {currentArticle.quote}
                </blockquote>
              )}

              {currentArticle.link && (
                <div className="pt-4 border-t border-[#1f1f24]">
                  <a
                    href={currentArticle.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#f59e0b] hover:text-[#fbbf24] font-medium"
                  >
                    <span>Read full source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
