import type {
  ScreenerStockItem,
  ScreenerStrategyId,
  TimeSeriesBreadthPoint,
} from '../types';

export interface GeneratedShareImage {
  jpegDataUrl: string;
  jpegBlob: Blob;
  pngBlob: Blob | null;
  width: number;
  height: number;
  filename: string;
  title: string;
  subtitle?: string;
}

export interface HomeMoverShareItem {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePercent: number;
  weekChangePercent: number;
  weekLow: number;
  weekHigh: number;
  volume: number;
}

const FONT_DISPLAY = '"Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif';
const FONT_SANS = '"IBM Plex Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';
const FONT_MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

const COLORS = {
  bg: '#09090b',
  surface: '#111114',
  surfaceAlt: '#151519',
  border: '#232329',
  borderLight: '#2e2e36',
  textPrimary: '#f4f4f5',
  textSecondary: '#a1a1aa',
  textMuted: '#71717a',
  amber: '#ff3b00',
  green: '#22c55e',
  red: '#ef4444',
  sky: '#38bdf8',
};

function formatIstTimestamp(): string {
  try {
    const now = new Date();
    const datePart = now.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = now.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${datePart} · ${timePart} IST`;
  } catch {
    return new Date().toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function formatIndianVol(vol: number): string {
  if (!vol || isNaN(vol)) return '—';
  if (vol >= 10000000) return `${(vol / 10000000).toFixed(2)} Cr`;
  if (vol >= 100000) return `${(vol / 100000).toFixed(1)} L`;
  if (vol >= 1000) return `${(vol / 1000).toFixed(0)} K`;
  return String(vol);
}

export function formatBreakoutAge(stock: ScreenerStockItem, strategy?: ScreenerStrategyId): {
  label: string;
  color: string;
} {
  const days = strategy === 'SERIAL_HIGH' ? stock.daysSinceNewHigh : stock.daysSinceBreakout;
  if (days === 0) return { label: 'TODAY', color: COLORS.green };
  if (days === 1) return { label: '1D AGO · WEEK', color: COLORS.amber };
  if (days <= 5) return { label: `${days}D AGO · WEEK`, color: COLORS.amber };
  if (days <= 15) return { label: `${days}D AGO`, color: COLORS.textSecondary };
  return { label: 'BASE', color: COLORS.textMuted };
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let str = text;
  while (str.length > 1 && ctx.measureText(`${str}…`).width > maxWidth) {
    str = str.slice(0, -1);
  }
  return `${str}…`;
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // ignore font loading timeout
    }
  }
}

async function finalizeCanvasToJpeg(
  canvas: HTMLCanvasElement,
  filename: string,
  title: string,
  subtitle?: string
): Promise<GeneratedShareImage> {
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.96);

  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode JPEG image'));
      },
      'image/jpeg',
      0.96
    );
  });

  const pngBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });

  return {
    jpegDataUrl,
    jpegBlob,
    pngBlob,
    width: canvas.width,
    height: canvas.height,
    filename: filename.endsWith('.jpg') ? filename : `${filename}.jpg`,
    title,
    subtitle,
  };
}

function drawInstitutionalFrame(
  ctx: CanvasRenderingContext2D,
  logicalW: number,
  logicalH: number,
  title: string,
  subtitle: string,
  metaRight?: string
): { contentTop: number; contentBottom: number; padX: number } {
  const padX = 44;

  // Background fill
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle outer hairline border
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, logicalW - 1, logicalH - 1);

  // Top dark orange institutional accent stripe (4px)
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(0, 0, logicalW, 4);

  // Brand header row — Bloomberg-style bold tight Neo-Grotesque wordmark
  ctx.save();
  if ('letterSpacing' in ctx) {
    (ctx as any).letterSpacing = '-0.9px';
  }
  ctx.font = `800 22px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('AtTheMoney', padX, 42);
  ctx.restore();

  // Single timestamp at top right
  ctx.font = `500 12px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.textMuted;
  ctx.textAlign = 'right';
  ctx.fillText(metaRight || formatIstTimestamp(), logicalW - padX, 40);

  // Main title
  ctx.save();
  if ('letterSpacing' in ctx) {
    (ctx as any).letterSpacing = '-0.6px';
  }
  ctx.textAlign = 'left';
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncateText(ctx, title, logicalW - padX * 2), padX, 84);
  ctx.restore();

  // Subtitle
  ctx.font = `400 13px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.textSecondary;
  ctx.fillText(truncateText(ctx, subtitle, logicalW - padX * 2), padX, 106);

  // Divider below header
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, 124);
  ctx.lineTo(logicalW - padX, 124);
  ctx.stroke();

  return {
    contentTop: 140,
    contentBottom: logicalH - 40,
    padX,
  };
}

function drawMiniSparklineOnCanvas(
  ctx: CanvasRenderingContext2D,
  values: number[],
  x: number,
  y: number,
  w: number,
  h: number,
  positive: boolean,
  pivot?: number
): void {
  if (!values || values.length < 2) return;
  const minVal = Math.min(...values, pivot ?? Infinity);
  const maxVal = Math.max(...values, pivot ?? -Infinity);
  const range = maxVal - minVal || 1;

  if (pivot !== undefined && pivot >= minVal && pivot <= maxVal) {
    const py = y + h - 2 - ((pivot - minVal) / range) * (h - 4);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 59, 0, 0.65)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = positive ? COLORS.green : COLORS.red;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  values.forEach((v, i) => {
    const px = x + (i / (values.length - 1)) * w;
    const py = y + h - 2 - ((v - minVal) / range) * (h - 4);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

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

/**
 * 1. TOP 5 SCREENER HIGH-QUALITY JPEG GENERATOR (2400px wide Retina JPEG)
 */
export async function renderTop5ScreenerJpeg(params: {
  title: string;
  subtitle: string;
  strategy: ScreenerStrategyId;
  stocks: ScreenerStockItem[];
  filename: string;
}): Promise<GeneratedShareImage> {
  await ensureFontsReady();

  const topStocks = params.stocks.slice(0, 5);
  const scale = 2; // 2400px wide crisp Retina JPEG
  const logicalW = 1200;
  const rowH = 88;
  const headerTableH = 38;
  const logicalH = 140 + headerTableH + Math.max(1, topStocks.length) * rowH + 44;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const { contentTop, padX } = drawInstitutionalFrame(
    ctx,
    logicalW,
    logicalH,
    params.title,
    params.subtitle
  );

  const tableW = logicalW - padX * 2;

  // Table Container Background
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(padX, contentTop, tableW, headerTableH + Math.max(1, topStocks.length) * rowH);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(padX, contentTop, tableW, headerTableH + Math.max(1, topStocks.length) * rowH);

  // Column x coordinates
  const colRank = padX + 22;
  const colSymbol = padX + 64;
  const colTiming = padX + 340;
  const colPrice = padX + 560;
  const colRet = padX + 675;
  const colMetric = padX + 845;
  const colSpark = padX + 895;
  const colScore = padX + tableW - 24;

  // Table Header
  ctx.fillStyle = '#0d0d10';
  ctx.fillRect(padX + 1, contentTop + 1, tableW - 2, headerTableH - 1);
  ctx.strokeStyle = COLORS.border;
  ctx.beginPath();
  ctx.moveTo(padX, contentTop + headerTableH);
  ctx.lineTo(padX + tableW, contentTop + headerTableH);
  ctx.stroke();

  ctx.font = `600 11px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('#', colRank, contentTop + 23);
  ctx.fillText('SYMBOL & SECTOR', colSymbol, contentTop + 23);
  ctx.fillText(
    params.strategy === 'LONG_TERM_BREAKOUT'
      ? 'BREAKOUT TIMING'
      : params.strategy === 'SERIAL_HIGH'
      ? 'HIGH RECENCY'
      : 'SIGNAL',
    colTiming,
    contentTop + 23
  );

  ctx.textAlign = 'right';
  ctx.fillText('PRICE (INR)', colPrice, contentTop + 23);
  ctx.fillText('1D / 3M', colRet, contentTop + 23);
  ctx.fillText(
    params.strategy === 'LONG_TERM_BREAKOUT'
      ? 'BASE · PIVOT'
      : params.strategy === 'SERIAL_HIGH'
      ? '15D HIGHS · ATH'
      : params.strategy === 'QUANT_MOMENTUM'
      ? 'CLENOW · ALPHA'
      : 'VCP · PIVOT',
    colMetric,
    contentTop + 23
  );
  ctx.textAlign = 'center';
  ctx.fillText('30D TREND', colSpark + 55, contentTop + 23);
  ctx.textAlign = 'right';
  ctx.fillText('SCORE', colScore, contentTop + 23);

  // Rows
  topStocks.forEach((stock, idx) => {
    const rowTop = contentTop + headerTableH + idx * rowH;
    if (idx % 2 === 1) {
      ctx.fillStyle = COLORS.surfaceAlt;
      ctx.fillRect(padX + 1, rowTop, tableW - 2, rowH);
    }
    if (idx > 0) {
      ctx.strokeStyle = '#1c1c22';
      ctx.beginPath();
      ctx.moveTo(padX, rowTop);
      ctx.lineTo(padX + tableW, rowTop);
      ctx.stroke();
    }

    // Left green/amber highlight bar for #1
    if (idx === 0) {
      ctx.fillStyle = COLORS.amber;
      ctx.fillRect(padX, rowTop, 3, rowH);
    }

    const midY = rowTop + 37;
    const subY = rowTop + 59;

    // Rank
    ctx.textAlign = 'left';
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillStyle = idx === 0 ? COLORS.amber : COLORS.textMuted;
    ctx.fillText(`0${idx + 1}`, colRank, midY + 4);

    // Symbol + Name + Sector
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(stock.symbol, colSymbol, midY);

    ctx.font = `400 12px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.textSecondary;
    ctx.fillText(
      truncateText(ctx, `${stock.name}  ·  ${stock.sector}`, 255),
      colSymbol,
      subY
    );

    // Timing / Recency
    const age = formatBreakoutAge(stock, params.strategy);
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = age.color;
    ctx.fillText(age.label, colTiming, midY);

    ctx.font = `400 11px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(
      truncateText(ctx, stock.breakoutType, 160),
      colTiming,
      subY
    );

    // Price
    ctx.textAlign = 'right';
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      `₹${stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      colPrice,
      midY
    );
    ctx.font = `400 11px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(`Vol ${stock.rvol.toFixed(1)}x`, colPrice, subY);

    // 1D & 3M Returns
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillStyle = stock.changePercent >= 0 ? COLORS.green : COLORS.red;
    ctx.fillText(
      `${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%`,
      colRet,
      midY
    );

    ctx.font = `500 12px ${FONT_MONO}`;
    ctx.fillStyle = stock.return3M >= 0 ? COLORS.green : COLORS.red;
    ctx.fillText(
      `3M ${stock.return3M >= 0 ? '+' : ''}${stock.return3M.toFixed(1)}%`,
      colRet,
      subY
    );

    // Strategy Metric
    if (params.strategy === 'LONG_TERM_BREAKOUT') {
      ctx.font = `600 13px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.textPrimary;
      ctx.fillText(`${stock.baseMonths}M · ₹${stock.pivotLevel.toFixed(0)}`, colMetric, midY);
      ctx.font = `500 11px ${FONT_MONO}`;
      ctx.fillStyle = stock.breakoutMarginPercent >= 0 ? COLORS.green : COLORS.amber;
      ctx.fillText(
        `${stock.breakoutMarginPercent >= 0 ? '+' : ''}${stock.breakoutMarginPercent.toFixed(1)}% · ${stock.zScore120.toFixed(1)}σ`,
        colMetric,
        subY
      );
    } else if (params.strategy === 'SERIAL_HIGH') {
      ctx.font = `600 13px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.green;
      ctx.fillText(`${stock.newHighDays15D}/15D Highs`, colMetric, midY);
      ctx.font = `500 11px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.amber;
      ctx.fillText(
        stock.distFromATH >= -0.5 ? 'AT 5Y ATH' : `ATH ${stock.distFromATH.toFixed(1)}%`,
        colMetric,
        subY
      );
    } else if (params.strategy === 'QUANT_MOMENTUM') {
      ctx.font = `600 13px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.textPrimary;
      ctx.fillText(`Clenow ${stock.clenowScore.toFixed(0)}`, colMetric, midY);
      ctx.font = `500 11px ${FONT_MONO}`;
      ctx.fillStyle = stock.rsAlpha3M >= 0 ? COLORS.green : COLORS.red;
      ctx.fillText(
        `R² ${stock.rSquared.toFixed(2)} · α ${stock.rsAlpha3M >= 0 ? '+' : ''}${stock.rsAlpha3M.toFixed(1)}%`,
        colMetric,
        subY
      );
    } else {
      ctx.font = `600 13px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.textPrimary;
      ctx.fillText(`VCP ${stock.vcpRatio.toFixed(2)}`, colMetric, midY);
      ctx.font = `500 11px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.textSecondary;
      ctx.fillText(
        `${stock.range10DPercent.toFixed(1)}% coil · ${stock.distFrom60DPivot.toFixed(1)}%`,
        colMetric,
        subY
      );
    }

    // 30D Sparkline
    drawMiniSparklineOnCanvas(
      ctx,
      stock.sparkline,
      colSpark,
      rowTop + 26,
      110,
      36,
      stock.return1M >= 0,
      stock.pivotLevel
    );

    // Score
    const score = getScoreForStrategy(stock, params.strategy);
    ctx.textAlign = 'right';
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillStyle = score >= 78 ? COLORS.green : score >= 62 ? COLORS.amber : COLORS.textPrimary;
    ctx.fillText(String(score), colScore, midY + 4);

    ctx.font = `400 10px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText('/100', colScore, subY);
  });

  return finalizeCanvasToJpeg(canvas, params.filename, params.title, params.subtitle);
}

/**
 * 2. SINGLE STOCK RESEARCH TEAR-SHEET JPEG GENERATOR
 */
export async function renderSingleStockJpeg(params: {
  stock: ScreenerStockItem;
  strategy: ScreenerStrategyId;
  strategyLabel: string;
  filename: string;
}): Promise<GeneratedShareImage> {
  await ensureFontsReady();

  const { stock, strategy, strategyLabel } = params;
  const score = getScoreForStrategy(stock, strategy);
  const age = formatBreakoutAge(stock, strategy);

  const scale = 2;
  const logicalW = 1200;
  const logicalH = 775;
  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const { contentTop, padX } = drawInstitutionalFrame(
    ctx,
    logicalW,
    logicalH,
    `${stock.symbol}  —  ${stock.name}`,
    `${stock.sector}  ·  ${strategyLabel} (${score}/100)  ·  ${age.label}`
  );

  const innerW = logicalW - padX * 2;

  // 4 KPI Cards Row
  const kpiGap = 14;
  const kpiW = (innerW - kpiGap * 3) / 4;
  const kpiH = 92;
  const kpis = [
    {
      label: 'LAST PRICE',
      val: `₹${stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
      sub: `${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}% (1D)`,
      subColor: stock.changePercent >= 0 ? COLORS.green : COLORS.red,
    },
    {
      label: '3M / 1Y RETURN',
      val: `${stock.return3M >= 0 ? '+' : ''}${stock.return3M.toFixed(1)}%`,
      sub: `1Y: ${stock.return1Y >= 0 ? '+' : ''}${stock.return1Y.toFixed(1)}%`,
      subColor: stock.return1Y >= 0 ? COLORS.green : COLORS.red,
    },
    {
      label: '52W HIGH / 5Y ATH',
      val: `₹${stock.week52High.toFixed(1)}`,
      sub: `${stock.distFrom52WHigh.toFixed(1)}% from 52W · ATH ${stock.distFromATH.toFixed(1)}%`,
      subColor: COLORS.amber,
    },
    {
      label: 'RELATIVE VOLUME',
      val: `${stock.rvol.toFixed(2)}x`,
      sub: `Volume ${formatIndianVol(stock.volume)}`,
      subColor: COLORS.textSecondary,
    },
  ];

  kpis.forEach((k, i) => {
    const x = padX + i * (kpiW + kpiGap);
    ctx.fillStyle = COLORS.surface;
    ctx.fillRect(x, contentTop, kpiW, kpiH);
    ctx.strokeStyle = COLORS.border;
    ctx.strokeRect(x, contentTop, kpiW, kpiH);

    ctx.textAlign = 'left';
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(k.label, x + 16, contentTop + 24);

    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(k.val, x + 16, contentTop + 56);

    ctx.font = `500 11px ${FONT_MONO}`;
    ctx.fillStyle = k.subColor;
    ctx.fillText(truncateText(ctx, k.sub, kpiW - 32), x + 16, contentTop + 78);
  });

  // 30-Session Trajectory Chart Box
  const chartTop = contentTop + kpiH + 20;
  const chartH = 290;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(padX, chartTop, innerW, chartH);
  ctx.strokeStyle = COLORS.border;
  ctx.strokeRect(padX, chartTop, innerW, chartH);

  ctx.textAlign = 'left';
  ctx.font = `600 12px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.textPrimary;
  ctx.fillText('30-Session Price Trajectory & Breakout Pivot', padX + 18, chartTop + 28);

  ctx.textAlign = 'right';
  ctx.font = `500 11px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.amber;
  ctx.fillText(
    `Pivot ₹${stock.pivotLevel.toFixed(2)} (${stock.breakoutMarginPercent >= 0 ? '+' : ''}${stock.breakoutMarginPercent.toFixed(1)}%)   ·   52W High ₹${stock.week52High.toFixed(2)}`,
    padX + innerW - 18,
    chartTop + 28
  );

  // Plot chart inside box
  const values = stock.sparkline || [];
  if (values.length >= 2) {
    const plotX = padX + 24;
    const plotY = chartTop + 50;
    const plotW = innerW - 48;
    const plotH = chartH - 76;

    const minVal = Math.min(...values, stock.pivotLevel) * 0.985;
    const maxVal = Math.max(...values, stock.week52High) * 1.01;
    const range = maxVal - minVal || 1;

    // Subtle horizontal grid
    ctx.strokeStyle = '#1a1a20';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = plotY + (g / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(plotX, gy);
      ctx.lineTo(plotX + plotW, gy);
      ctx.stroke();
    }

    // Pivot dashed line
    const pivotY = plotY + plotH - ((stock.pivotLevel - minVal) / range) * plotH;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 59, 0, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(plotX, pivotY);
    ctx.lineTo(plotX + plotW, pivotY);
    ctx.stroke();
    ctx.restore();

    // Gradient area fill
    const grad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
    grad.addColorStop(0, 'rgba(34, 197, 94, 0.22)');
    grad.addColorStop(1, 'rgba(34, 197, 94, 0.0)');

    ctx.beginPath();
    values.forEach((v, i) => {
      const px = plotX + (i / (values.length - 1)) * plotW;
      const py = plotY + plotH - ((v - minVal) / range) * plotH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line stroke
    ctx.beginPath();
    values.forEach((v, i) => {
      const px = plotX + (i / (values.length - 1)) * plotW;
      const py = plotY + plotH - ((v - minVal) / range) * plotH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = COLORS.green;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Last point dot
    const lastX = plotX + plotW;
    const lastY = plotY + plotH - ((values[values.length - 1] - minVal) / range) * plotH;
    ctx.fillStyle = COLORS.green;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6 Quant Metrics Grid
  const gridTop = chartTop + chartH + 20;
  const cols = 3;
  const cellGap = 12;
  const cellW = (innerW - cellGap * (cols - 1)) / cols;
  const cellH = 54;
  const quantMetrics = [
    { label: 'Base Structure', value: `${stock.baseMonths} Months` },
    { label: '120D Z-Score', value: `${stock.zScore120.toFixed(2)}σ` },
    { label: 'Clenow R² Fit', value: stock.rSquared.toFixed(3) },
    { label: 'VCP Ratio (σ10/σ60)', value: stock.vcpRatio.toFixed(2) },
    {
      label: '3M Alpha vs NIFTY',
      value: `${stock.rsAlpha3M >= 0 ? '+' : ''}${stock.rsAlpha3M.toFixed(1)}%`,
      color: stock.rsAlpha3M >= 0 ? COLORS.green : COLORS.red,
    },
    { label: 'RSI (14)', value: stock.rsi14.toFixed(1) },
  ];

  quantMetrics.forEach((m, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * (cellW + cellGap);
    const y = gridTop + row * (cellH + cellGap);

    ctx.fillStyle = COLORS.surface;
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = COLORS.border;
    ctx.strokeRect(x, y, cellW, cellH);

    ctx.textAlign = 'left';
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(m.label, x + 16, y + 32);

    ctx.textAlign = 'right';
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillStyle = m.color || '#ffffff';
    ctx.fillText(m.value, x + cellW - 16, y + 32);
  });

  // Concise Thesis Line
  const thesisY = gridTop + cellH * 2 + cellGap + 34;
  ctx.textAlign = 'left';
  ctx.font = `500 12px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.textSecondary;
  ctx.fillText(truncateText(ctx, `THESIS:  ${stock.thesis}`, innerW), padX, thesisY);

  return finalizeCanvasToJpeg(
    canvas,
    params.filename,
    `${stock.symbol} · ${strategyLabel}`,
    `${stock.sector} · Score ${score}/100`
  );
}

/**
 * 3. HOME MOVERS BOX (Top Gainers, Top Decliners, Penny Stocks) JPEG GENERATOR
 */
export async function renderHomeMoversJpeg(params: {
  title: string;
  subtitle: string;
  mode: 'GAINERS' | 'DECLINERS' | 'PENNY';
  stocks: HomeMoverShareItem[];
  filename: string;
}): Promise<GeneratedShareImage> {
  await ensureFontsReady();

  const rows = params.stocks.slice(0, 10);
  const scale = 2;
  const logicalW = 1200;
  const headerTableH = 38;
  const rowH = 56;
  const logicalH = 140 + headerTableH + Math.max(1, rows.length) * rowH + 44;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const { contentTop, padX } = drawInstitutionalFrame(
    ctx,
    logicalW,
    logicalH,
    params.title,
    params.subtitle
  );

  const tableW = logicalW - padX * 2;
  const tableH = headerTableH + Math.max(1, rows.length) * rowH;

  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(padX, contentTop, tableW, tableH);
  ctx.strokeStyle = COLORS.border;
  ctx.strokeRect(padX, contentTop, tableW, tableH);

  // Header
  ctx.fillStyle = '#0d0d10';
  ctx.fillRect(padX + 1, contentTop + 1, tableW - 2, headerTableH - 1);
  ctx.strokeStyle = COLORS.border;
  ctx.beginPath();
  ctx.moveTo(padX, contentTop + headerTableH);
  ctx.lineTo(padX + tableW, contentTop + headerTableH);
  ctx.stroke();

  const colRank = padX + 20;
  const colSym = padX + 58;
  const colSector = padX + 380;
  const colPrice = padX + 670;
  const col1D = padX + 795;
  const col1W = padX + 925;
  const colVol = padX + tableW - 22;

  ctx.font = `600 11px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('#', colRank, contentTop + 23);
  ctx.fillText('SYMBOL', colSym, contentTop + 23);
  ctx.fillText('SECTOR', colSector, contentTop + 23);
  ctx.textAlign = 'right';
  ctx.fillText('PRICE', colPrice, contentTop + 23);
  ctx.fillText(params.mode === 'PENNY' ? '1W MOVE' : '1D MOVE', col1D, contentTop + 23);
  ctx.fillText(params.mode === 'PENNY' ? '1D MOVE' : '1W MOVE', col1W, contentTop + 23);
  ctx.fillText('VOLUME', colVol, contentTop + 23);

  rows.forEach((st, idx) => {
    const rowTop = contentTop + headerTableH + idx * rowH;
    if (idx % 2 === 1) {
      ctx.fillStyle = COLORS.surfaceAlt;
      ctx.fillRect(padX + 1, rowTop, tableW - 2, rowH);
    }
    if (idx > 0) {
      ctx.strokeStyle = '#1c1c22';
      ctx.beginPath();
      ctx.moveTo(padX, rowTop);
      ctx.lineTo(padX + tableW, rowTop);
      ctx.stroke();
    }
    if (idx === 0) {
      ctx.fillStyle =
        params.mode === 'DECLINERS'
          ? COLORS.red
          : params.mode === 'PENNY'
          ? COLORS.amber
          : COLORS.green;
      ctx.fillRect(padX, rowTop, 3, rowH);
    }

    const yMain = rowTop + 25;
    const ySub = rowTop + 43;

    ctx.textAlign = 'left';
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = idx === 0 ? COLORS.amber : COLORS.textMuted;
    ctx.fillText(String(idx + 1).padStart(2, '0'), colRank, yMain + 4);

    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(st.symbol, colSym, yMain);
    ctx.font = `400 11px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(truncateText(ctx, st.name, 290), colSym, ySub);

    ctx.font = `400 12px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.textSecondary;
    ctx.fillText(truncateText(ctx, st.sector, 200), colSector, yMain + 5);

    ctx.textAlign = 'right';
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillStyle = params.mode === 'PENNY' ? COLORS.amber : '#ffffff';
    ctx.fillText(
      `₹${st.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      colPrice,
      yMain + 5
    );

    const primaryVal = params.mode === 'PENNY' ? st.weekChangePercent : st.changePercent;
    const secondaryVal = params.mode === 'PENNY' ? st.changePercent : st.weekChangePercent;

    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillStyle = primaryVal >= 0 ? COLORS.green : COLORS.red;
    ctx.fillText(`${primaryVal >= 0 ? '+' : ''}${primaryVal.toFixed(2)}%`, col1D, yMain + 5);

    ctx.font = `500 12px ${FONT_MONO}`;
    ctx.fillStyle = secondaryVal >= 0 ? COLORS.green : COLORS.red;
    ctx.fillText(`${secondaryVal >= 0 ? '+' : ''}${secondaryVal.toFixed(2)}%`, col1W, yMain + 5);

    ctx.font = `400 12px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textSecondary;
    ctx.fillText(formatIndianVol(st.volume), colVol, yMain + 5);
  });

  return finalizeCanvasToJpeg(canvas, params.filename, params.title, params.subtitle);
}

/**
 * 4. HISTORICAL BREADTH HEATMAP MATRIX JPEG GENERATOR
 */
export async function renderBreadthHeatmapJpeg(params: {
  indexName: string;
  timeframe: '3M' | '6M';
  rows: TimeSeriesBreadthPoint[];
  includeEma9: boolean;
  filename: string;
}): Promise<GeneratedShareImage> {
  await ensureFontsReady();

  const sliceRows = params.rows.slice(0, 22);
  const scale = 2;
  const logicalW = 1200;
  const headerH = 38;
  const rowH = 36;
  const logicalH = 140 + headerH + Math.max(1, sliceRows.length) * rowH + 44;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const title = `${params.indexName} · Historical Breadth Matrix`;
  const subtitle = `Daily EMA Participation Heatmap (${params.timeframe} Window · Latest ${sliceRows.length} Sessions)`;

  const { contentTop, padX } = drawInstitutionalFrame(ctx, logicalW, logicalH, title, subtitle);
  const tableW = logicalW - padX * 2;
  const tableH = headerH + Math.max(1, sliceRows.length) * rowH;

  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(padX, contentTop, tableW, tableH);
  ctx.strokeStyle = COLORS.border;
  ctx.strokeRect(padX, contentTop, tableW, tableH);

  const emaCols = params.includeEma9
    ? [
        { key: 'aboveEma9Percent', label: 'EMA 9' },
        { key: 'aboveEma20Percent', label: 'EMA 20' },
        { key: 'aboveEma50Percent', label: 'EMA 50' },
        { key: 'aboveEma100Percent', label: 'EMA 100' },
        { key: 'aboveEma200Percent', label: 'EMA 200' },
      ]
    : [
        { key: 'aboveEma20Percent', label: 'EMA 20' },
        { key: 'aboveEma50Percent', label: 'EMA 50' },
        { key: 'aboveEma100Percent', label: 'EMA 100' },
        { key: 'aboveEma200Percent', label: 'EMA 200' },
      ];

  const dateColW = 150;
  const priceColW = 180;
  const emaCellW = (tableW - dateColW - priceColW) / emaCols.length;

  // Header
  ctx.fillStyle = '#0d0d10';
  ctx.fillRect(padX + 1, contentTop + 1, tableW - 2, headerH - 1);
  ctx.font = `600 11px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('DATE', padX + 20, contentTop + 23);

  ctx.textAlign = 'center';
  emaCols.forEach((col, i) => {
    const cx = padX + dateColW + i * emaCellW + emaCellW / 2;
    ctx.fillText(col.label, cx, contentTop + 23);
  });

  ctx.textAlign = 'right';
  ctx.fillText('INDEX CLOSE', padX + tableW - 20, contentTop + 23);

  const getHeatColor = (pct: number): { bg: string; fg: string } => {
    if (pct >= 80) return { bg: '#34d399', fg: '#09090b' };
    if (pct >= 70) return { bg: '#bef264', fg: '#09090b' };
    if (pct >= 50) return { bg: '#fbbf24', fg: '#09090b' };
    if (pct >= 35) return { bg: '#fb923c', fg: '#09090b' };
    if (pct >= 20) return { bg: '#27272a', fg: '#f4f4f5' };
    return { bg: '#991b1b', fg: '#ffffff' };
  };

  sliceRows.forEach((pt, idx) => {
    const rTop = contentTop + headerH + idx * rowH;
    ctx.strokeStyle = '#18181d';
    ctx.beginPath();
    ctx.moveTo(padX, rTop);
    ctx.lineTo(padX + tableW, rTop);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `500 12px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(pt.date, padX + 20, rTop + 22);

    emaCols.forEach((col, cIdx) => {
      const pct = Math.round(Number((pt as any)[col.key] ?? 0));
      const { bg, fg } = getHeatColor(pct);
      const cx = padX + dateColW + cIdx * emaCellW + 4;
      ctx.fillStyle = bg;
      ctx.fillRect(cx, rTop + 4, emaCellW - 8, rowH - 8);

      ctx.textAlign = 'center';
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.fillStyle = fg;
      ctx.fillText(`${pct}%`, cx + (emaCellW - 8) / 2, rTop + 22);
    });

    ctx.textAlign = 'right';
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(
      pt.indexPrice
        ? pt.indexPrice.toLocaleString('en-IN', { maximumFractionDigits: 1 })
        : '—',
      padX + tableW - 20,
      rTop + 22
    );
  });

  return finalizeCanvasToJpeg(canvas, params.filename, title, subtitle);
}

/**
 * Helper: Inline computed SVG styles from live DOM node onto clone so Tailwind utility classes render identically inside standalone SVG image serialization.
 */
function cloneSvgWithInlineStyles(sourceSvg: SVGSVGElement): {
  svgString: string;
  width: number;
  height: number;
} {
  const rect = sourceSvg.getBoundingClientRect();
  const width = Math.max(
    320,
    Math.round(rect.width || Number(sourceSvg.getAttribute('width')) || 900)
  );
  const height = Math.max(
    200,
    Math.round(rect.height || Number(sourceSvg.getAttribute('height')) || 520)
  );

  const clone = sourceSvg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }

  const origElements = [sourceSvg, ...Array.from(sourceSvg.querySelectorAll('*'))];
  const cloneElements = [clone, ...Array.from(clone.querySelectorAll('*'))];

  const propsToInline = [
    'fill',
    'fill-opacity',
    'stroke',
    'stroke-width',
    'stroke-opacity',
    'stroke-dasharray',
    'stroke-linecap',
    'stroke-linejoin',
    'opacity',
    'font-family',
    'font-size',
    'font-weight',
    'letter-spacing',
    'text-anchor',
    'dominant-baseline',
  ];

  for (let i = 0; i < origElements.length && i < cloneElements.length; i++) {
    const origEl = origElements[i];
    const cloneEl = cloneElements[i] as SVGElement;
    const tag = origEl.tagName.toLowerCase();
    if (tag === 'defs' || tag === 'lineargradient' || tag === 'radialgradient' || tag === 'stop' || tag === 'filter') {
      continue;
    }

    const cs = window.getComputedStyle(origEl);
    for (const prop of propsToInline) {
      const attrVal = origEl.getAttribute(prop);
      if (attrVal && attrVal.includes('url(#')) {
        // Keep local gradient/filter reference intact so standalone SVG data URI resolves it cleanly
        continue;
      }
      const val = cs.getPropertyValue(prop);
      if (!val || val === 'normal' || (val === 'none' && prop === 'stroke-dasharray')) continue;
      if (val.includes('url(') && val.includes('#')) {
        const match = val.match(/#([A-Za-z0-9_-]+)/);
        if (match) {
          cloneEl.style.setProperty(prop, `url(#${match[1]})`);
          continue;
        }
      }
      if (prop === 'font-family') {
        // Ensure clean Inter / JetBrains Mono fallbacks inside serialized SVG
        const cleaned = val.includes('Mono') ? FONT_MONO : FONT_SANS;
        cloneEl.style.setProperty(prop, cleaned);
      } else {
        cloneEl.style.setProperty(prop, val);
      }
    }
    cloneEl.removeAttribute('class');
  }

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(clone);
  if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return { svgString, width, height };
}

/**
 * 5. UNIVERSAL HIGH-DPI SVG CHART TO JPEG EXPORTER
 * Works with RRG Chart, Return Scatter Chart, Recharts Breadth Trend, and Stock Detail Charts!
 */
export async function renderSvgChartJpeg(params: {
  svgElement: SVGSVGElement;
  title: string;
  subtitle: string;
  metaRight?: string;
  legendItems?: { label: string; color: string }[];
  filename: string;
}): Promise<GeneratedShareImage> {
  await ensureFontsReady();

  const { svgString, width: srcW, height: srcH } = cloneSvgWithInlineStyles(params.svgElement);

  const scale = 2; // 2400px wide crisp Retina JPEG
  const logicalW = 1200;
  const padX = 44;
  const innerW = logicalW - padX * 2;
  const aspect = srcH / srcW;
  const targetChartW = innerW - 32;
  const targetChartH = Math.min(760, Math.max(360, Math.round(targetChartW * aspect)));
  const legendH = params.legendItems && params.legendItems.length > 0 ? 36 : 0;
  const logicalH = 140 + targetChartH + 32 + legendH + 44;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  const { contentTop } = drawInstitutionalFrame(
    ctx,
    logicalW,
    logicalH,
    params.title,
    params.subtitle,
    params.metaRight
  );

  // Chart card surface
  const boxH = targetChartH + 32 + legendH;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(padX, contentTop, innerW, boxH);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(padX, contentTop, innerW, boxH);

  // Load SVG into image and draw crisp at 2x
  const svgBase64 = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, padX + 16, contentTop + 16, targetChartW, targetChartH);
      resolve();
    };
    img.onerror = () => reject(new Error('Failed to render chart SVG'));
    img.src = svgBase64;
  });

  // Optional crisp legend row below chart
  if (params.legendItems && params.legendItems.length > 0) {
    const legY = contentTop + targetChartH + 38;
    ctx.font = `500 11px ${FONT_MONO}`;
    const totalW = params.legendItems.reduce(
      (acc, item) => acc + 18 + ctx.measureText(item.label).width + 22,
      0
    );
    let cursorX = Math.max(padX + 20, padX + (innerW - totalW) / 2);

    params.legendItems.forEach((item) => {
      ctx.fillStyle = item.color;
      ctx.fillRect(cursorX, legY - 9, 10, 10);
      ctx.fillStyle = COLORS.textSecondary;
      ctx.textAlign = 'left';
      ctx.fillText(item.label, cursorX + 15, legY);
      cursorX += 18 + ctx.measureText(item.label).width + 22;
    });
  }

  return finalizeCanvasToJpeg(canvas, params.filename, params.title, params.subtitle);
}
