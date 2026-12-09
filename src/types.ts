export type TopTab = 'HUB' | 'BREADTH' | 'ROTATION' | 'SCATTER' | 'SCREENER' | 'NEWS';

export type SidebarTab = 'WATCHLIST' | 'SCANNERS' | 'CHAT' | 'ANALYTICS' | 'MACRO' | 'ALERTS';

export interface Holding {
  symbol: string;
  name: string;
  shares: number;
  price: number;
  chgPct: number;
  mktVal: number;
  pnl: number;
  sparkline: 'up' | 'down';
  history?: number[];
}

export interface WorldIndex {
  name: string;
  last: string;
  chg: string;
  chgPct: string;
  isUp: boolean;
  vol: string;
  trend: number[];
}

export interface Commodity {
  name: string;
  price: string;
  chgPct: string;
  isUp: boolean;
}

export interface NewsStory {
  id: string;
  time: string;
  source: string;
  headline: string;
  urgency: 'flash' | 'high' | 'normal';
  ticker?: string;
  category: 'ALL' | 'MACRO' | 'TECH';
  tags?: string[];
  lastPrice?: string;
  priceChg?: string;
  volume?: string;
  avgVolume?: string;
  bodyParagraphs?: string[];
  analystNote?: string;
  quote?: string;
  intradayBars?: { height: number; isUp: boolean }[];
}

export interface StockDetails {
  symbol: string;
  fullName: string;
  price: number;
  change: number;
  changePercent: number;
  volume: string;
  vwap: number;
  dayHigh: number;
  dayLow: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  earningsDays: number;
  fundamentals: {
    mktCap: string;
    peTtm: string;
    epsTtm: string;
    divYield: string;
    beta5y: string;
    nextEr: string;
    shortInt: string;
    instOwn: string;
  };
  rsi: number;
  headlines: {
    title: string;
    source: string;
    time: string;
    mvs: string;
    isPositive?: boolean;
    isNeutral?: boolean;
  }[];
}

// -------------------------------------------------------------
// Legacy Breadth, RRG & Scatter Types for full compatibility
// -------------------------------------------------------------

export interface StockBreadthItem {
  symbol: string;
  ticker: string;
  name: string;
  sector: string;
  currentPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  week52High: number;
  week52Low: number;
  distFrom52WHighPercent: number;
  emas: {
    ema9: number;
    ema20: number;
    ema50: number;
    ema100: number;
    ema200: number;
    isAboveEma9: boolean;
    isAboveEma20: boolean;
    isAboveEma50: boolean;
    isAboveEma100: boolean;
    isAboveEma200: boolean;
    diffEma9Percent: number;
    diffEma20Percent: number;
    diffEma50Percent: number;
    diffEma100Percent: number;
    diffEma200Percent: number;
  };
  rsi: {
    rsi14: number;
    isAbove50: boolean;
    isOverbought: boolean;
    isOversold: boolean;
  };
  macd: {
    macdLine: number;
    signalLine: number;
    histogram: number;
    isBullish: boolean;
  };
  bullishScore: number;
  isGoldenStack: boolean;
  isDeathStack: boolean;
  isGoldenCross: boolean;
  isNear20DHigh: boolean;
  history?: {
    date: string;
    close: number;
    ema9?: number;
    ema20?: number;
    ema50?: number;
    ema100?: number;
    ema200?: number;
    rsi14?: number;
    macdLine?: number;
    signalLine?: number;
    histogram?: number;
  }[];
}

export interface BreadthMetric {
  count: number;
  total: number;
  percentage: number;
  bullishSymbols: string[];
  bearishSymbols: string[];
}

export interface SectorBreadth {
  sector: string;
  totalStocks: number;
  aboveEma9Percent: number;
  aboveEma20Percent: number;
  aboveEma50Percent: number;
  aboveEma100Percent: number;
  aboveEma200Percent: number;
  rsiAbove50Percent: number;
  macdBullishPercent: number;
  avgChangePercent: number;
}

export interface TimeSeriesBreadthPoint {
  date: string;
  aboveEma9Percent: number;
  aboveEma20Percent: number;
  aboveEma50Percent: number;
  aboveEma100Percent: number;
  aboveEma200Percent: number;
  rsiAbove50Percent: number;
  indexPrice: number;
  niftyPrice?: number;
}

export interface MarketBreadthResponse {
  indexId: string;
  indexName: string;
  indexCategory: string;
  indexInfo: {
    symbol?: string;
    name?: string;
    price: number;
    change: number;
    changePercent: number;
    dayHigh?: number;
    dayLow?: number;
    week52High?: number;
    week52Low?: number;
    previousClose?: number;
    volume?: number;
    timestamp?: string;
  };
  advanceDecline: {
    advances: number;
    declines: number;
    unchanged: number;
    ratio: number;
    ratioFormatted: string;
    sentiment: 'Strong Advances' | 'Mild Advances' | 'Neutral' | 'Mild Declines' | 'Strong Declines';
  };
  relativeStrength: {
    score: number;
    benchmarkDiffPercent: number;
    status: 'Strong Outperformer' | 'Moderate Outperformer' | 'In-Line' | 'Underperformer' | 'Severe Laggard';
    outperforming: boolean;
    benchmarkName: string;
  };
  summary: {
    totalStocks: number;
    aboveEma9: BreadthMetric;
    aboveEma20: BreadthMetric;
    aboveEma50: BreadthMetric;
    aboveEma100: BreadthMetric;
    aboveEma200: BreadthMetric;
    rsiAbove50: BreadthMetric;
    macdBullish: BreadthMetric;
    goldenCrossCount: number;
    aboveAllEmasCount: number;
    belowAllEmasCount: number;
    goldenStackCount: number;
    marketStance: string;
    marketStanceReason: string;
  };
  sectorBreadth: SectorBreadth[];
  timeSeriesBreadth: TimeSeriesBreadthPoint[];
  stocks: StockBreadthItem[];
  lastUpdated: string;
  cached: boolean;
}

export type RRGQuadrant = 'Leading' | 'Weakening' | 'Lagging' | 'Improving';

export interface RRGDataPoint {
  date: string;
  rsRatio: number;
  rsMomentum: number;
  rawRelativeStrength: number;
  quadrant: RRGQuadrant;
  distanceFromBenchmark: number;
  headingAngle: number;
}

export interface RRGSectorItem {
  id: string;
  name: string;
  shortName: string;
  ticker: string;
  category: string;
  color: string;
  accentHex: string;
  currentRsRatio: number;
  currentRsMomentum: number;
  previousRsRatio: number;
  previousRsMomentum: number;
  ratioChange: number;
  momentumChange: number;
  quadrant: RRGQuadrant;
  previousQuadrant: RRGQuadrant;
  distanceFromBenchmark: number;
  headingAngle: number;
  trail: RRGDataPoint[];
  latestClose: number;
  benchmarkClose: number;
}

export interface RRGResponse {
  benchmark?: {
    id: string;
    name: string;
    ticker: string;
    currentPrice: number;
    changePercent: number;
  };
  benchmarkId?: string;
  benchmarkName?: string;
  benchmarkTicker?: string;
  benchmarkClose?: number;
  timeframe: string;
  trailLength: number;
  sectors: RRGSectorItem[];
  quadrantCounts: {
    leading: number;
    weakening: number;
    lagging: number;
    improving: number;
  };
  lastUpdated: string;
  cached?: boolean;
}

export type ScatterTimeframe = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y';
export type ScatterQuadrant = 'leaders' | 'reversals' | 'pullbacks' | 'laggards';

export interface ScatterDataPoint {
  symbol: string;
  ticker: string;
  name: string;
  sector: string;
  weight: number;
  currentPrice: number;
  xReturn: number;
  yReturn: number;
  quadrant: ScatterQuadrant;
  relativeAlpha: number;
  distanceFromCenter: number;
  weightedContribY?: number;
}

export interface ScatterRegressionMetrics {
  slope: number;
  intercept: number;
  correlation: number;
  rSquared: number;
  formula?: string;
  equation?: string;
  trend?: 'positive' | 'negative' | 'flat';
}

export interface NiftyScatterConstituentItem {
  symbol: string;
  ticker: string;
  name: string;
  sector: string;
  weight: number;
  currentPrice: number;
  returns: Record<ScatterTimeframe, number>;
}

export interface ScatterMatrixResponse {
  indexId: string;
  indexName: string;
  benchmark?: {
    symbol: string;
    name: string;
    ticker: string;
    currentPrice: number;
    returns: Record<string, number>;
  };
  constituents?: NiftyScatterConstituentItem[];
  indexTicker?: string;
  benchmarkPrice?: number;
  timeframeX?: ScatterTimeframe;
  timeframeY?: ScatterTimeframe;
  benchmarkReturnX?: number;
  benchmarkReturnY?: number;
  dataPoints?: ScatterDataPoint[];
  regression?: ScatterRegressionMetrics;
  quadrantCounts?: {
    leading?: number;
    weakening?: number;
    lagging?: number;
    improving?: number;
    leaders?: number;
    reversals?: number;
    pullbacks?: number;
    laggards?: number;
  };
  leaders?: ScatterDataPoint[];
  laggards?: ScatterDataPoint[];
  highWeightMovers?: ScatterDataPoint[];
  lastUpdated: string;
  cached?: boolean;
}

export interface IndexTickerItem {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  isUp: boolean;
}

export interface MarketTickerResponse {
  success: boolean;
  data: {
    nifty: IndexTickerItem;
    bankNifty: IndexTickerItem;
    sensex: IndexTickerItem;
    vix: IndexTickerItem;
  };
  timestamp: string;
}

export interface MarketNewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  sourceCode: string;
  pubDate: string;
  timeAgo: string;
  relatedStock?: { name: string; ticker: string };
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  category: 'CORPORATE' | 'ECONOMY' | 'POLICY' | 'GLOBAL' | 'MARKET' | 'COMMODITY';
  // Terminal Reader detailed attributes (Bloomberg / Institutional style)
  articleId?: string;
  isFlash?: boolean;
  timeFormatted?: string;
  timeColor?: 'red' | 'amber' | 'gray';
  tags?: string[];
  metrics?: {
    symbol: string;
    price: string;
    change: string;
    isUp: boolean;
    volume: string;
    avgVolume: string;
    intradayBars?: { height: number; isUp: boolean }[];
  };
  leadDispatch?: string;
  bodyParagraphs?: string[];
  quote?: string;
}

export type ScreenerStrategyId = 'LONG_TERM_BREAKOUT' | 'SERIAL_HIGH' | 'QUANT_MOMENTUM' | 'VCP_SQUEEZE';

export type BreakoutTiming = 'TODAY' | 'THIS_WEEK' | 'RECENT' | 'BASE';

export interface ScreenerStockItem {
  symbol: string;
  ticker: string;
  name: string;
  sector: string;
  price: number;
  changePercent: number;
  return1W: number;
  return1M: number;
  return3M: number;
  return6M: number;
  return1Y: number;
  week52High: number;
  week52Low: number;
  allTimeHigh5Y: number;
  distFrom52WHigh: number;
  distFromATH: number;
  pivotLevel: number;
  breakoutMarginPercent: number;
  baseMonths: number;
  daysSinceBreakout: number;
  breakoutTiming: BreakoutTiming;
  daysSinceNewHigh: number;
  zScore120: number;
  rvol: number;
  volume: number;
  rsi14: number;
  ema20: number;
  ema50: number;
  ema200: number;
  isGoldenStack: boolean;
  newHighDays15D: number;
  consecutiveUpStreak: number;
  upDays10D: number;
  annualizedSlope: number;
  rSquared: number;
  clenowScore: number;
  rsAlpha3M: number;
  trendTemplateScore: number;
  vcpRatio: number;
  range10DPercent: number;
  distFrom60DPivot: number;
  longTermBreakoutScore: number;
  serialHighScore: number;
  quantMomentumScore: number;
  vcpSqueezeScore: number;
  breakoutType: string;
  thesis: string;
  sparkline: number[];
}

export interface SectorBreakoutSummary {
  sector: string;
  totalUniverse: number;
  breakoutCount: number;
  serialHighCount: number;
  momentumCount: number;
  vcpCount: number;
  avgBreakoutScore: number;
  topSymbols: string[];
}

export interface QuantScreenerResponse {
  universeCount: number;
  liveSyncedCount: number;
  benchmarkReturn3M: number;
  longTermBreakouts: ScreenerStockItem[];
  serialHighRunners: ScreenerStockItem[];
  quantMomentum: ScreenerStockItem[];
  vcpSqueeze: ScreenerStockItem[];
  sectorBreakdown: SectorBreakoutSummary[];
  lastUpdated: string;
}


