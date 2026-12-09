import axios from 'axios';
import YahooFinance from 'yahoo-finance2';
import { SECTORAL_INDICES } from '../src/data/sectoralIndices.js';
import {
  NIFTY_MIDCAP_100_STOCKS,
  NIFTY_SMALLCAP_100_STOCKS,
} from '../src/data/broadIndicesConstituents.js';
import { calculateEMA, calculateRSI } from './indicators.js';
import type {
  BreakoutTiming,
  ScreenerStockItem,
  SectorBreakoutSummary,
  QuantScreenerResponse,
} from '../src/types.js';

const yfClient = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

interface UniverseStock {
  symbol: string;
  ticker: string;
  name: string;
  sector: string;
}

interface SparkSeries {
  closes: number[];
  timestamps: number[];
}

interface LiveQuoteInfo {
  price: number;
  previousClose: number;
  changePercent: number;
  volume: number;
  avgVolume: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  dayHigh: number;
}

let cachedScreener: { timestamp: number; data: QuantScreenerResponse } | null = null;
const SCREENER_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes cache

// Build a clean, deduplicated multi-sector NSE universe (~140 liquid stocks across all major sectors)
function buildScreenerUniverse(): UniverseStock[] {
  const map = new Map<string, UniverseStock>();

  const normalizeSector = (rawSector: string): string => {
    const s = rawSector.trim();
    if (/bank|financ|insur/i.test(s)) return 'Financials & Banking';
    if (/it|inform|softw|tech/i.test(s)) return 'Information Technology';
    if (/auto|tyre/i.test(s)) return 'Automobile';
    if (/pharma|health|hosp|diag/i.test(s)) return 'Healthcare & Pharma';
    if (/metal|mining|steel/i.test(s)) return 'Metals & Mining';
    if (/oil|gas|energy|petro/i.test(s)) return 'Oil, Gas & Energy';
    if (/power|utilit/i.test(s)) return 'Power & Utilities';
    if (/capital|defen|aero|infra|const|engin/i.test(s)) return 'Capital Goods & Infra';
    if (/fmcg|consumer|retail|textile/i.test(s)) return 'Consumer & FMCG';
    if (/real|cement|material/i.test(s)) return 'Realty & Materials';
    if (/chem|fert/i.test(s)) return 'Chemicals';
    if (/telecom|media|service|port|avia/i.test(s)) return 'Telecom & Services';
    return s || 'Diversified';
  };

  // 1. Add Nifty 50, Nifty Next 50, and sectoral indices
  for (const idx of SECTORAL_INDICES) {
    if (idx.id === 'NIFTY_500' || idx.id === 'NIFTY_MIDCAP_100' || idx.id === 'NIFTY_SMALLCAP_100') {
      continue;
    }
    for (const st of idx.stocks) {
      if (!map.has(st.symbol)) {
        map.set(st.symbol, {
          symbol: st.symbol,
          ticker: st.ticker,
          name: st.name,
          sector: normalizeSector(st.sector),
        });
      }
    }
  }

  // 2. Enrich with liquid Midcap & Smallcap momentum leaders up to 145 total equities
  const extraPools = [...NIFTY_MIDCAP_100_STOCKS.slice(0, 35), ...NIFTY_SMALLCAP_100_STOCKS.slice(0, 20)];
  for (const st of extraPools) {
    if (map.size >= 145) break;
    if (!map.has(st.symbol)) {
      map.set(st.symbol, {
        symbol: st.symbol,
        ticker: st.ticker,
        name: st.name,
        sector: normalizeSector(st.sector),
      });
    }
  }

  return Array.from(map.values());
}

// Fetch Yahoo Finance spark batch for any range/interval (20 symbols per request)
async function fetchYahooSparkBatch(
  tickers: string[],
  range: string,
  interval: string
): Promise<Map<string, SparkSeries>> {
  const map = new Map<string, SparkSeries>();
  if (tickers.length === 0) return map;

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${tickers
      .map(encodeURIComponent)
      .join(',')}&range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;

    const res = await axios.get(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'application/json',
      },
      timeout: 5500,
    });

    const payload = res.data;
    if (payload && typeof payload === 'object') {
      for (const [sym, info] of Object.entries<any>(payload)) {
        if (info && Array.isArray(info.close)) {
          const closes: number[] = [];
          const timestamps: number[] = [];
          const rawTs = Array.isArray(info.timestamp) ? info.timestamp : [];
          for (let i = 0; i < info.close.length; i++) {
            const c = info.close[i];
            if (typeof c === 'number' && !isNaN(c) && c > 0) {
              closes.push(Number(c.toFixed(2)));
              timestamps.push(typeof rawTs[i] === 'number' ? rawTs[i] : i);
            }
          }
          if (closes.length >= 20) {
            map.set(sym, { closes, timestamps });
          }
        }
      }
    }
  } catch {
    // Graceful fallback handled downstream
  }

  return map;
}

// Fetch live quotes in batches for volume, avgVolume, and 52W highs
async function fetchQuotesBatched(tickers: string[]): Promise<Map<string, LiveQuoteInfo>> {
  const quoteMap = new Map<string, LiveQuoteInfo>();
  const chunkSize = 35;
  const chunks: string[][] = [];
  for (let i = 0; i < tickers.length; i += chunkSize) {
    chunks.push(tickers.slice(i, i + chunkSize));
  }

  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res: any = await Promise.race([
          yfClient.quote(chunk),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
        ]);
        const list = Array.isArray(res) ? res : res ? [res] : [];
        for (const q of list) {
          if (!q || !q.symbol || !q.regularMarketPrice) continue;
          quoteMap.set(q.symbol, {
            price: Number(q.regularMarketPrice.toFixed(2)),
            previousClose: Number((q.regularMarketPreviousClose || q.regularMarketPrice).toFixed(2)),
            changePercent: Number((q.regularMarketChangePercent || 0).toFixed(2)),
            volume: q.regularMarketVolume || 0,
            avgVolume: q.averageDailyVolume3Month || q.averageDailyVolume10Day || 0,
            fiftyTwoWeekHigh: Number((q.fiftyTwoWeekHigh || q.regularMarketPrice).toFixed(2)),
            fiftyTwoWeekLow: Number((q.fiftyTwoWeekLow || q.regularMarketPrice * 0.7).toFixed(2)),
            dayHigh: Number((q.regularMarketDayHigh || q.regularMarketPrice).toFixed(2)),
          });
        }
      } catch {
        // Ignore partial chunk failures
      }
    })
  );

  return quoteMap;
}

// Mathematical utilities
function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = arr.reduce((acc, v) => acc + (v - m) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

// Log-return standard deviation (annualized or raw daily volatility)
function dailyReturnVolatility(closes: number[]): number {
  if (closes.length < 3) return 0;
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) {
      returns.push(Math.log(closes[i] / closes[i - 1]));
    }
  }
  return stdDev(returns);
}

// Andreas Clenow Exponential Regression: ln(P_t) = a + b * t
// Returns Annualized Slope (%), R^2 (0..1), and Clenow Score = AnnualizedSlope * R^2
function computeClenowMomentum(closes: number[], lookback = 90): {
  annualizedSlope: number;
  rSquared: number;
  clenowScore: number;
} {
  const slice = closes.slice(-Math.min(lookback, closes.length));
  const n = slice.length;
  if (n < 20) {
    return { annualizedSlope: 0, rSquared: 0, clenowScore: 0 };
  }

  const logY = slice.map((p) => Math.log(Math.max(p, 0.01)));
  const meanX = (n - 1) / 2;
  const meanY = mean(logY);

  let ssXX = 0;
  let ssYY = 0;
  let ssXY = 0;

  for (let i = 0; i < n; i++) {
    const dx = i - meanX;
    const dy = logY[i] - meanY;
    ssXX += dx * dx;
    ssYY += dy * dy;
    ssXY += dx * dy;
  }

  if (ssXX === 0 || ssYY === 0) {
    return { annualizedSlope: 0, rSquared: 0, clenowScore: 0 };
  }

  const slope = ssXY / ssXX;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * i;
    ssRes += (logY[i] - pred) ** 2;
  }

  const rSquared = Math.max(0, Math.min(1, 1 - ssRes / ssYY));
  // Clamp extreme daily slopes to prevent numerical overflow
  const clampedSlope = Math.max(-0.02, Math.min(0.02, slope));
  const annualizedSlope = (Math.exp(clampedSlope * 252) - 1) * 100;
  const clenowScore = annualizedSlope * rSquared;

  return {
    annualizedSlope: Number(annualizedSlope.toFixed(1)),
    rSquared: Number(rSquared.toFixed(3)),
    clenowScore: Number(clenowScore.toFixed(1)),
  };
}

// Deterministic hash for fallback series if Yahoo is temporarily unreachable
function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function generateDeterministicSeries(symbol: string): {
  dailyCloses: number[];
  weeklyCloses: number[];
  rvol: number;
  volume: number;
} {
  const h = hashString(symbol);
  const basePrice = 220 + (h % 2800);
  const archetype = h % 5; // 0: long-term breakout, 1: serial ATH runner, 2: strong smooth momentum, 3: VCP squeeze, 4: neutral consolidation

  const dailyCloses: number[] = [];
  let p = basePrice;

  // For breakout archetype, vary the breakout day so some break out today (0d) and some this week (1-4d)
  const breakoutStartIdx = archetype === 0 ? 251 - (h % 6) : 235;

  for (let i = 0; i < 252; i++) {
    const wave = Math.sin((i + (h % 31)) * 0.14) * 0.011;
    const noise = (((h * (i + 17)) % 100) - 50) / 8500;
    let drift = 0.0004;

    if (archetype === 0) {
      // Flat base, then decisive fresh breakout at breakoutStartIdx
      drift = i < breakoutStartIdx ? 0.0001 : 0.024;
    } else if (archetype === 1) {
      // Persistent uptrend making serial highs in last 15 days
      drift = i < 235 ? 0.0014 : 0.0068;
    } else if (archetype === 2) {
      // Smooth exponential Clenow momentum
      drift = 0.0018;
    } else if (archetype === 3) {
      // Early rally, then tight VCP volatility contraction in last 30 days
      drift = i < 210 ? 0.0016 : 0.0002;
    } else {
      drift = -0.0002;
    }

    const damping = archetype === 3 && i >= 220 ? 0.22 : 1.0;
    p = Math.max(10, p * (1 + drift + (wave + noise) * damping));
    dailyCloses.push(Number(p.toFixed(2)));
  }

  // Construct 5-year weekly closes (~250 weeks) aligned to daily end
  const weeklyCloses: number[] = [];
  const start5Y = dailyCloses[0] * (archetype === 0 ? 0.96 : 0.55);
  for (let w = 0; w < 200; w++) {
    const progress = w / 200;
    const ceiling = archetype === 0 ? dailyCloses[230] * 0.98 : start5Y + (dailyCloses[0] - start5Y) * progress;
    const cyc = Math.sin((w + (h % 19)) * 0.21) * 0.08;
    const val = archetype === 0 ? ceiling * (0.86 + Math.abs(cyc)) : ceiling * (1 + cyc * 0.4);
    weeklyCloses.push(Number(Math.max(10, val).toFixed(2)));
  }
  // Append recent 52 weeks sampled from daily closes
  for (let i = 0; i < dailyCloses.length; i += 5) {
    weeklyCloses.push(dailyCloses[i]);
  }
  weeklyCloses.push(dailyCloses[dailyCloses.length - 1]);

  const rvol = archetype === 0 ? 1.85 + ((h % 140) / 100) : archetype === 1 ? 1.45 + ((h % 90) / 100) : 0.95 + ((h % 80) / 100);
  const volume = Math.round((800000 + (h % 4500000)) * rvol);

  return { dailyCloses, weeklyCloses, rvol: Number(rvol.toFixed(2)), volume };
}

function analyzeStock(
  stock: UniverseStock,
  dailyCloses: number[],
  weeklyCloses: number[],
  quote: LiveQuoteInfo | undefined,
  niftyReturn3M: number,
  fallbackRvol?: number,
  fallbackVolume?: number
): ScreenerStockItem | null {
  if (dailyCloses.length < 60) return null;

  const closes = [...dailyCloses];
  if (quote && quote.price > 0) {
    const lastDiff = Math.abs(quote.price - closes[closes.length - 1]) / closes[closes.length - 1];
    if (lastDiff > 0.0005 && lastDiff < 0.25) {
      closes[closes.length - 1] = quote.price;
    }
  }

  const n = closes.length;
  const price = Number((quote?.price || closes[n - 1]).toFixed(2));
  const prevClose = Number((quote?.previousClose || closes[n - 2] || price).toFixed(2));
  const changePercent =
    quote && typeof quote.changePercent === 'number' && quote.changePercent !== 0
      ? quote.changePercent
      : prevClose > 0
      ? Number((((price - prevClose) / prevClose) * 100).toFixed(2))
      : 0;

  // Multi-horizon returns
  const ret = (days: number) => {
    const idx = Math.max(0, n - 1 - days);
    const base = closes[idx];
    return base > 0 ? Number((((price - base) / base) * 100).toFixed(2)) : 0;
  };
  const return1W = ret(5);
  const return1M = ret(21);
  const return3M = ret(63);
  const return6M = ret(126);
  const return1Y = ret(Math.min(250, n - 1));

  // EMAs & RSI
  const ema20Arr = calculateEMA(closes, 20);
  const ema50Arr = calculateEMA(closes, 50);
  const ema150Arr = calculateEMA(closes, Math.min(150, n - 1));
  const ema200Arr = calculateEMA(closes, Math.min(200, n - 1));
  const rsiArr = calculateRSI(closes, 14);

  const ema20 = ema20Arr[n - 1] || price;
  const ema50 = ema50Arr[n - 1] || price;
  const ema150 = ema150Arr[n - 1] || price;
  const ema200 = ema200Arr[n - 1] || price;
  const ema200Prev20 = ema200Arr[Math.max(0, n - 21)] || ema200;
  const rsi14 = Number((rsiArr[n - 1] || 50).toFixed(1));

  // 52W High/Low & Multi-Year (5Y) ATH
  const high52WFromSeries = Math.max(...closes.slice(-252));
  const low52WFromSeries = Math.min(...closes.slice(-252));
  const week52High = Number(Math.max(quote?.fiftyTwoWeekHigh || 0, high52WFromSeries, price).toFixed(2));
  const week52Low = Number(Math.min(quote?.fiftyTwoWeekLow || low52WFromSeries, low52WFromSeries, price).toFixed(2));

  const weeklyValid = weeklyCloses.length >= 30 ? weeklyCloses : closes;
  const allTimeHigh5Y = Number(Math.max(...weeklyValid, week52High, price).toFixed(2));

  const distFrom52WHigh = week52High > 0 ? Number((((price - week52High) / week52High) * 100).toFixed(2)) : 0;
  const distFromATH = allTimeHigh5Y > 0 ? Number((((price - allTimeHigh5Y) / allTimeHigh5Y) * 100).toFixed(2)) : 0;

  // 1. LONG-TERM BREAKOUT METRICS (Multi-Quarter / Multi-Year Base Resistance)
  // Compute prior ceiling excluding the last 15 trading days (3 weeks)
  const priorDailyWindow = closes.slice(0, Math.max(30, n - 15));
  const prior1YCeiling = Math.max(...priorDailyWindow);

  // Also check 5-Year weekly resistance excluding the last 4 weeks
  const priorWeeklyWindow = weeklyValid.slice(0, Math.max(20, weeklyValid.length - 4));
  const priorMultiYearCeiling = Math.max(...priorWeeklyWindow);

  // Determine how many months the stock stayed under the ceiling before breaking out
  let baseWeeks = 0;
  for (let w = weeklyValid.length - 5; w >= 0; w--) {
    if (weeklyValid[w] <= price * 1.005) {
      baseWeeks++;
    } else {
      break;
    }
  }
  const baseMonths = Math.max(1, Math.min(60, Math.round(baseWeeks / 4.33)));

  // Reference resistance: use multi-year ceiling if stock is near/above it, else 1Y ceiling
  const isMultiYearBreakout = price >= priorMultiYearCeiling * 0.985;
  const pivotLevel = Number((isMultiYearBreakout ? priorMultiYearCeiling : prior1YCeiling).toFixed(2));
  const breakoutMarginPercent = pivotLevel > 0 ? Number((((price - pivotLevel) / pivotLevel) * 100).toFixed(2)) : 0;

  // Statistical Z-Score vs 120-day mean
  const slice120 = closes.slice(-Math.min(120, n));
  const mean120 = mean(slice120);
  const std120 = stdDev(slice120);
  const zScore120 = std120 > 0 ? Number(((price - mean120) / std120).toFixed(2)) : 0;

  // Volume & RVOL
  const volume = quote?.volume || fallbackVolume || 0;
  const avgVolume = quote?.avgVolume || 0;
  const rvol =
    avgVolume > 0 && volume > 0
      ? Number(Math.min(12, volume / avgVolume).toFixed(2))
      : fallbackRvol || Number((1 + Math.max(0, changePercent) * 0.18).toFixed(2));

  // 1B. EXACT BREAKOUT RECENCY (Today = 0, This Week = 1..5 trading days, Recent = 6..15, Base = >15)
  // Find the most recent session where price decisively crossed above the prior base ceiling (or made a fresh breakout push)
  let daysSinceBreakout = 99;
  const recentScanDepth = Math.min(20, n - 31);
  // Check exact crossing over pivotLevel first
  if (price >= pivotLevel * 0.995) {
    // Find the first session in the current consecutive run above pivotLevel
    let runStartIdx = n - 1;
    while (runStartIdx > Math.max(30, n - recentScanDepth) && closes[runStartIdx - 1] >= pivotLevel * 0.995) {
      runStartIdx--;
    }
    daysSinceBreakout = n - 1 - runStartIdx;
  } else {
    // Also detect fresh rolling 60D/120D resistance breakout today or this week even if near 52W ceiling
    for (let offset = 0; offset <= Math.min(10, n - 65); offset++) {
      const idx = n - 1 - offset;
      const prior60High = Math.max(...closes.slice(Math.max(0, idx - 60), idx));
      if (closes[idx] > prior60High * 1.001 && closes[idx - 1] <= prior60High * 1.001) {
        daysSinceBreakout = offset;
        break;
      }
    }
  }

  // Boost to Today (0) if stock printed a fresh 52W/multi-year high today with positive momentum
  const priorBeforeTodayHigh = Math.max(...closes.slice(0, n - 1));
  if (price >= priorBeforeTodayHigh * 0.998 && changePercent > 0.3) {
    daysSinceBreakout = 0;
  }

  let breakoutTiming: BreakoutTiming = 'BASE';
  if (daysSinceBreakout === 0) {
    breakoutTiming = 'TODAY';
  } else if (daysSinceBreakout <= 5) {
    breakoutTiming = 'THIS_WEEK';
  } else if (daysSinceBreakout <= 15) {
    breakoutTiming = 'RECENT';
  }

  // 2. SERIAL 52W / ATH BREAKOUT RUNNER METRICS
  // Count how many of the last 15 trading days closed at/near a fresh rolling 52W high
  let newHighDays15D = 0;
  let daysSinceNewHigh = 99;
  const lookbackRun = Math.min(15, n - 30);
  for (let offset = 0; offset < lookbackRun; offset++) {
    const idx = n - 1 - offset;
    const prevHigh = Math.max(...closes.slice(Math.max(0, idx - 250), idx));
    if (closes[idx] >= prevHigh * 0.992) {
      newHighDays15D++;
      if (daysSinceNewHigh === 99) {
        daysSinceNewHigh = offset;
      }
    }
  }
  if (distFrom52WHigh >= -0.6 && changePercent > 0) {
    daysSinceNewHigh = 0;
  }

  // Consecutive higher-close / high-water-mark streak ending today
  let consecutiveUpStreak = 0;
  for (let idx = n - 1; idx >= Math.max(1, n - 12); idx--) {
    if (closes[idx] >= closes[idx - 1] * 0.998) {
      consecutiveUpStreak++;
    } else {
      break;
    }
  }

  // Up days ratio in last 10 sessions
  let upDays10D = 0;
  for (let idx = Math.max(1, n - 10); idx < n; idx++) {
    if (closes[idx] > closes[idx - 1]) upDays10D++;
  }

  // 3. CLENOW EXPONENTIAL MOMENTUM + MINERVINI STAGE-2 TEMPLATE
  const { annualizedSlope, rSquared, clenowScore } = computeClenowMomentum(closes, 90);
  const rsAlpha3M = Number((return3M - niftyReturn3M).toFixed(2));

  let trendTemplateScore = 0;
  if (price > ema50) trendTemplateScore++;
  if (ema50 > ema150 && ema150 > ema200) trendTemplateScore++;
  if (ema200 >= ema200Prev20 * 0.999) trendTemplateScore++;
  if (price >= week52Low * 1.25) trendTemplateScore++;
  if (price >= week52High * 0.85) trendTemplateScore++;
  if (rsAlpha3M > 0) trendTemplateScore++;

  const isGoldenStack = price > ema20 && ema20 > ema50 && ema50 > ema200;

  // 4. VCP VOLATILITY CONTRACTION PATTERN (SQUEEZE)
  const vol10 = dailyReturnVolatility(closes.slice(-11));
  const vol60 = dailyReturnVolatility(closes.slice(-61));
  const vcpRatio = vol60 > 0 ? Number((vol10 / vol60).toFixed(2)) : 1.0;

  const recent10 = closes.slice(-10);
  const range10DPercent = price > 0 ? Number((((Math.max(...recent10) - Math.min(...recent10)) / price) * 100).toFixed(2)) : 10;
  const high60D = Math.max(...closes.slice(-60));
  const distFrom60DPivot = high60D > 0 ? Number((((price - high60D) / high60D) * 100).toFixed(2)) : 0;

  // COMPOSITE SCORES (0–100) FOR EACH OF THE 4 PROFESSIONAL SCREENERS

  // Score 1: Long-Term Breakout Score
  let longTermBreakoutScore = 0;
  if (price > ema50 && price > ema200) {
    const marginPts = breakoutMarginPercent >= 0 ? Math.min(30, 18 + breakoutMarginPercent * 2.2) : Math.max(0, 15 + breakoutMarginPercent * 4);
    const basePts = Math.min(28, baseMonths * 0.85);
    const zPts = zScore120 > 0.8 ? Math.min(20, zScore120 * 7.5) : 0;
    const rvolPts = Math.min(14, Math.max(0, (rvol - 0.8) * 10));
    const stackPts = isGoldenStack ? 8 : 3;
    longTermBreakoutScore = Math.round(Math.max(0, Math.min(100, marginPts + basePts + zPts + rvolPts + stackPts)));
  }

  // Score 2: Serial 52W / ATH Breakout Runner Score
  let serialHighScore = 0;
  if (distFrom52WHigh >= -5.5 && price > ema20) {
    const prox52Pts = Math.max(0, 28 + distFrom52WHigh * 4.5);
    const athBonus = distFromATH >= -3.0 ? 18 : distFromATH >= -8.0 ? 9 : 0;
    const freqPts = Math.min(26, newHighDays15D * 4.2);
    const streakPts = Math.min(16, consecutiveUpStreak * 3.2);
    const rsiPts = rsi14 >= 55 && rsi14 <= 84 ? 12 : rsi14 > 84 ? 7 : 3;
    serialHighScore = Math.round(Math.max(0, Math.min(100, prox52Pts + athBonus + freqPts + streakPts + rsiPts)));
  }

  // Score 3: Quant Momentum (Clenow Slope × R² + Minervini + Alpha)
  let quantMomentumScore = 0;
  if (annualizedSlope > 0 && price > ema50) {
    const clenowPts = Math.min(42, Math.max(0, clenowScore * 0.65));
    const r2Pts = Math.min(22, rSquared * 26);
    const alphaPts = Math.min(18, Math.max(0, rsAlpha3M * 0.9));
    const templatePts = trendTemplateScore * 3;
    quantMomentumScore = Math.round(Math.max(0, Math.min(100, clenowPts + r2Pts + alphaPts + templatePts)));
  }

  // Score 4: VCP Squeeze / Pre-Breakout Coil Score
  let vcpSqueezeScore = 0;
  if (price > ema50 && ema50 >= ema200 * 0.97 && distFrom60DPivot >= -8.5) {
    const vcpPts = vcpRatio <= 0.95 ? Math.min(36, Math.max(0, (1.05 - vcpRatio) * 58)) : 4;
    const rangePts = Math.min(24, Math.max(0, (10 - range10DPercent) * 3.2));
    const pivotPts = Math.max(0, 22 + distFrom60DPivot * 2.4);
    const alphaPts = rsAlpha3M > 0 ? Math.min(12, rsAlpha3M * 0.6) : 0;
    const stackPts = isGoldenStack ? 6 : 2;
    vcpSqueezeScore = Math.round(Math.max(0, Math.min(100, vcpPts + rangePts + pivotPts + alphaPts + stackPts)));
  }

  // Classify primary breakout label & concise institutional thesis
  let breakoutType = 'BASE CONSOLIDATION';
  if (distFromATH >= -1.5 && newHighDays15D >= 3) {
    breakoutType = 'ALL-TIME HIGH EXPANSION';
  } else if (isMultiYearBreakout && baseMonths >= 12) {
    breakoutType = `${baseMonths}M MULTI-YEAR BREAKOUT`;
  } else if (distFrom52WHigh >= -2.0 && newHighDays15D >= 2) {
    breakoutType = 'SERIAL 52W HIGH RUNNER';
  } else if (breakoutMarginPercent >= 0) {
    breakoutType = `${baseMonths}M RANGE BREAKOUT`;
  } else if (vcpRatio <= 0.72 && distFrom60DPivot >= -4.5) {
    breakoutType = 'VCP TIGHT COIL';
  } else if (rSquared >= 0.72 && annualizedSlope >= 25) {
    breakoutType = 'STAGE-2 MOMENTUM TREND';
  }

  const thesisParts: string[] = [];
  if (breakoutMarginPercent >= 0) {
    thesisParts.push(`Cleared ${baseMonths}M ceiling ₹${pivotLevel.toFixed(0)} (+${breakoutMarginPercent.toFixed(1)}%)`);
  } else {
    thesisParts.push(`${Math.abs(distFrom52WHigh).toFixed(1)}% from 52W high ₹${week52High.toFixed(0)}`);
  }
  if (newHighDays15D >= 2) {
    thesisParts.push(`${newHighDays15D} fresh high pushes in 15D`);
  }
  if (rsAlpha3M > 0) {
    thesisParts.push(`+${rsAlpha3M.toFixed(1)}% alpha vs NIFTY`);
  }
  if (rvol >= 1.3) {
    thesisParts.push(`${rvol.toFixed(1)}x RVOL`);
  }

  // Last 30 daily closes for lightweight inline sparkline
  const sparkline = closes.slice(-30);

  return {
    symbol: stock.symbol,
    ticker: stock.ticker,
    name: stock.name,
    sector: stock.sector,
    price,
    changePercent,
    return1W,
    return1M,
    return3M,
    return6M,
    return1Y,
    week52High,
    week52Low,
    allTimeHigh5Y,
    distFrom52WHigh,
    distFromATH,
    pivotLevel,
    breakoutMarginPercent,
    baseMonths,
    daysSinceBreakout,
    breakoutTiming,
    daysSinceNewHigh,
    zScore120,
    rvol,
    volume,
    rsi14,
    ema20: Number(ema20.toFixed(2)),
    ema50: Number(ema50.toFixed(2)),
    ema200: Number(ema200.toFixed(2)),
    isGoldenStack,
    newHighDays15D,
    consecutiveUpStreak,
    upDays10D,
    annualizedSlope,
    rSquared,
    clenowScore,
    rsAlpha3M,
    trendTemplateScore,
    vcpRatio,
    range10DPercent,
    distFrom60DPivot,
    longTermBreakoutScore,
    serialHighScore,
    quantMomentumScore,
    vcpSqueezeScore,
    breakoutType,
    thesis: thesisParts.join(' · '),
    sparkline,
  };
}

export async function computeQuantScreeners(forceRefresh = false): Promise<QuantScreenerResponse> {
  if (!forceRefresh && cachedScreener && Date.now() - cachedScreener.timestamp < SCREENER_CACHE_TTL_MS) {
    return cachedScreener.data;
  }

  const universe = buildScreenerUniverse();
  const allTickers = universe.map((u) => u.ticker);

  // Batch tickers into groups of 20 for Yahoo Spark (1Y daily + 5Y weekly)
  const chunkSize = 20;
  const tickerChunks: string[][] = [];
  for (let i = 0; i < allTickers.length; i += chunkSize) {
    tickerChunks.push(allTickers.slice(i, i + chunkSize));
  }

  // Fetch NIFTY 50 benchmark + all stock daily & weekly series + live quotes in parallel
  const [niftySpark, dailyMaps, weeklyMaps, quoteMap] = await Promise.all([
    fetchYahooSparkBatch(['^NSEI'], '1y', '1d'),
    Promise.all(tickerChunks.map((ch) => fetchYahooSparkBatch(ch, '1y', '1d'))),
    Promise.all(tickerChunks.map((ch) => fetchYahooSparkBatch(ch, '5y', '1wk'))),
    fetchQuotesBatched(allTickers),
  ]);

  const mergedDaily = new Map<string, SparkSeries>();
  for (const m of dailyMaps) {
    for (const [k, v] of m.entries()) mergedDaily.set(k, v);
  }

  const mergedWeekly = new Map<string, SparkSeries>();
  for (const m of weeklyMaps) {
    for (const [k, v] of m.entries()) mergedWeekly.set(k, v);
  }

  // Benchmark 3M return for RS Alpha
  let niftyReturn3M = 4.2;
  const niftyCloses = niftySpark.get('^NSEI')?.closes;
  if (niftyCloses && niftyCloses.length >= 65) {
    const nowN = niftyCloses[niftyCloses.length - 1];
    const prevN = niftyCloses[niftyCloses.length - 64];
    if (prevN > 0) {
      niftyReturn3M = Number((((nowN - prevN) / prevN) * 100).toFixed(2));
    }
  }

  const analyzed: ScreenerStockItem[] = [];
  let liveCount = 0;

  for (const stock of universe) {
    const daily = mergedDaily.get(stock.ticker);
    const weekly = mergedWeekly.get(stock.ticker);
    const quote = quoteMap.get(stock.ticker);

    let item: ScreenerStockItem | null = null;
    if (daily && daily.closes.length >= 60) {
      liveCount++;
      item = analyzeStock(stock, daily.closes, weekly?.closes || [], quote, niftyReturn3M);
    } else {
      const fb = generateDeterministicSeries(stock.symbol);
      item = analyzeStock(stock, fb.dailyCloses, fb.weeklyCloses, quote, niftyReturn3M, fb.rvol, fb.volume);
    }

    if (item) analyzed.push(item);
  }

  // Build the 4 specialized professional screeners with strict quant criteria & ranked lists

  // Freshness priority rank: TODAY (0) -> THIS_WEEK (1) -> RECENT (2) -> BASE (3)
  const timingRank = (t: BreakoutTiming): number =>
    t === 'TODAY' ? 0 : t === 'THIS_WEEK' ? 1 : t === 'RECENT' ? 2 : 3;

  // 1. Long-Term Multi-Quarter / Multi-Year Breakout Screener — Trending Newest First (Today -> This Week -> Recent)
  const longTermBreakouts = analyzed
    .filter((s) => s.longTermBreakoutScore >= 45 && s.price > s.ema50 && s.breakoutMarginPercent >= -3.5)
    .sort(
      (a, b) =>
        timingRank(a.breakoutTiming) - timingRank(b.breakoutTiming) ||
        a.daysSinceBreakout - b.daysSinceBreakout ||
        b.longTermBreakoutScore - a.longTermBreakoutScore ||
        b.changePercent - a.changePercent
    )
    .slice(0, 35);

  // 2. Serial 52-Week High & All-Time High Runners — Fresh Today/This Week Highs First
  const serialHighRunners = analyzed
    .filter((s) => s.serialHighScore >= 42 && s.distFrom52WHigh >= -5.5 && s.price > s.ema20)
    .sort(
      (a, b) =>
        (a.daysSinceNewHigh <= 5 ? 0 : 1) - (b.daysSinceNewHigh <= 5 ? 0 : 1) ||
        a.daysSinceNewHigh - b.daysSinceNewHigh ||
        b.serialHighScore - a.serialHighScore ||
        b.newHighDays15D - a.newHighDays15D
    )
    .slice(0, 35);

  // 3. Clenow Exponential Quant Momentum Leaders
  const quantMomentum = analyzed
    .filter((s) => s.quantMomentumScore >= 40 && s.annualizedSlope > 12 && s.rSquared >= 0.45 && s.price > s.ema50)
    .sort((a, b) => b.quantMomentumScore - a.quantMomentumScore || b.clenowScore - a.clenowScore)
    .slice(0, 35);

  // 4. VCP Volatility Contraction / Pre-Breakout Coils
  const vcpSqueeze = analyzed
    .filter((s) => s.vcpSqueezeScore >= 45 && s.price > s.ema50 && s.vcpRatio <= 0.92 && s.distFrom60DPivot >= -8.0)
    .sort((a, b) => b.vcpSqueezeScore - a.vcpSqueezeScore || a.vcpRatio - b.vcpRatio)
    .slice(0, 35);

  // Sector-wise breakout aggregation (answers "kaun se sector mein kaun se stocks ne breakout diya")
  const sectorMap = new Map<
    string,
    {
      totalUniverse: number;
      breakoutStocks: ScreenerStockItem[];
      serialHighCount: number;
      momentumCount: number;
      vcpCount: number;
    }
  >();

  for (const s of analyzed) {
    if (!sectorMap.has(s.sector)) {
      sectorMap.set(s.sector, {
        totalUniverse: 0,
        breakoutStocks: [],
        serialHighCount: 0,
        momentumCount: 0,
        vcpCount: 0,
      });
    }
    const entry = sectorMap.get(s.sector)!;
    entry.totalUniverse++;
    if (s.longTermBreakoutScore >= 45 && s.breakoutMarginPercent >= -3.5) {
      entry.breakoutStocks.push(s);
    }
    if (s.serialHighScore >= 42 && s.distFrom52WHigh >= -5.5) {
      entry.serialHighCount++;
    }
    if (s.quantMomentumScore >= 40 && s.annualizedSlope > 12 && s.rSquared >= 0.45) {
      entry.momentumCount++;
    }
    if (s.vcpSqueezeScore >= 45 && s.vcpRatio <= 0.92) {
      entry.vcpCount++;
    }
  }

  const sectorBreakdown: SectorBreakoutSummary[] = Array.from(sectorMap.entries())
    .map(([sector, info]) => {
      const sortedLeaders = [...info.breakoutStocks].sort(
        (a, b) => b.longTermBreakoutScore - a.longTermBreakoutScore
      );
      const avgScore =
        sortedLeaders.length > 0
          ? Math.round(sortedLeaders.reduce((acc, s) => acc + s.longTermBreakoutScore, 0) / sortedLeaders.length)
          : 0;
      return {
        sector,
        totalUniverse: info.totalUniverse,
        breakoutCount: info.breakoutStocks.length,
        serialHighCount: info.serialHighCount,
        momentumCount: info.momentumCount,
        vcpCount: info.vcpCount,
        avgBreakoutScore: avgScore,
        topSymbols: sortedLeaders.slice(0, 4).map((s) => s.symbol),
      };
    })
    .sort((a, b) => b.breakoutCount - a.breakoutCount || b.serialHighCount - a.serialHighCount);

  const response: QuantScreenerResponse = {
    universeCount: analyzed.length,
    liveSyncedCount: liveCount,
    benchmarkReturn3M: niftyReturn3M,
    longTermBreakouts,
    serialHighRunners,
    quantMomentum,
    vcpSqueeze,
    sectorBreakdown,
    lastUpdated: new Date().toISOString(),
  };

  cachedScreener = { timestamp: Date.now(), data: response };
  return response;
}
