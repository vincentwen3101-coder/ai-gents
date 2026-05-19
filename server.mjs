import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(import.meta.dirname);
const requestedPort = Number(process.env.PORT || process.argv[2] || 5178);
const symbolMap = {
  AAPL: { provider: "yahoo", symbol: "AAPL" },
  NVDA: { provider: "yahoo", symbol: "NVDA" },
  TSLA: { provider: "yahoo", symbol: "TSLA" },
  "0700.HK": { provider: "yahoo", symbol: "0700.HK" },
  "9988.HK": { provider: "yahoo", symbol: "9988.HK" },
  "600519.SH": { provider: "yahoo", symbol: "600519.SS" },
  "000300.SH": { provider: "yahoo", symbol: "000300.SS" },
  SPX: { provider: "yahoo", symbol: "^GSPC" },
  EURUSD: { provider: "yahoo", symbol: "EURUSD=X" },
  BTCUSDT: { provider: "binance", symbol: "BTCUSDT" }
};
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};

function writeJson(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function normalizeInterval(interval) {
  return {
    "1m": "1m",
    "5m": "5m",
    "1d": "1d",
    "1w": "1wk"
  }[interval] || "1d";
}

function normalizeRange(interval) {
  if (interval === "1m") return "1d";
  if (interval === "5m") return "5d";
  return "1y";
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchYahooCandles(symbol, interval) {
  const yahooInterval = normalizeInterval(interval);
  const range = normalizeRange(interval);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${yahooInterval}`;
  const response = await fetch(url, {
    headers: { "user-agent": "TradingDesk-Pro/1.0" }
  });
  if (!response.ok) throw new Error(`Yahoo Finance returned ${response.status}`);
  const payload = await response.json();
  const result = payload.chart?.result?.[0];
  const timestamps = result?.timestamp || [];
  const quote = result?.indicators?.quote?.[0] || {};
  const candles = timestamps.map((time, index) => ({
    time: new Date(time * 1000).toISOString(),
    open: toNumber(quote.open?.[index]),
    high: toNumber(quote.high?.[index]),
    low: toNumber(quote.low?.[index]),
    close: toNumber(quote.close?.[index]),
    volume: toNumber(quote.volume?.[index]) || 0
  })).filter(row => [row.open, row.high, row.low, row.close].every(value => value !== null));
  if (!candles.length) throw new Error("Yahoo Finance returned no candles");
  return {
    source: "Yahoo Finance",
    providerSymbol: symbol,
    marketTime: result.meta?.regularMarketTime ? new Date(result.meta.regularMarketTime * 1000).toISOString() : new Date().toISOString(),
    price: toNumber(result.meta?.regularMarketPrice) ?? candles[candles.length - 1].close,
    currency: result.meta?.currency || "",
    candles
  };
}

async function fetchBinanceCandles(symbol, interval) {
  const binanceInterval = interval === "1w" ? "1w" : interval === "1m" ? "1m" : interval === "5m" ? "5m" : "1d";
  const limit = binanceInterval === "1d" ? 220 : 240;
  const url = `https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${binanceInterval}&limit=${limit}`;
  const response = await fetch(url, {
    headers: { "user-agent": "TradingDesk-Pro/1.0" }
  });
  if (!response.ok) throw new Error(`Binance returned ${response.status}`);
  const payload = await response.json();
  const candles = payload.map(row => ({
    time: new Date(row[0]).toISOString(),
    open: Number(row[1]),
    high: Number(row[2]),
    low: Number(row[3]),
    close: Number(row[4]),
    volume: Number(row[5])
  })).filter(row => [row.open, row.high, row.low, row.close].every(Number.isFinite));
  if (!candles.length) throw new Error("Binance returned no candles");
  return {
    source: "Binance Spot",
    providerSymbol: symbol,
    marketTime: candles[candles.length - 1].time,
    price: candles[candles.length - 1].close,
    currency: "USDT",
    candles
  };
}

async function handleApi(req, res) {
  const parsed = new URL(req.url || "/", "http://localhost");
  if (parsed.pathname !== "/api/candles") {
    writeJson(res, 404, { error: "Unknown API endpoint" });
    return;
  }
  const requestedSymbol = parsed.searchParams.get("symbol") || "AAPL";
  const interval = parsed.searchParams.get("interval") || "1d";
  const mapped = symbolMap[requestedSymbol] || { provider: "yahoo", symbol: requestedSymbol };
  try {
    const data = mapped.provider === "binance"
      ? await fetchBinanceCandles(mapped.symbol, interval)
      : await fetchYahooCandles(mapped.symbol, interval);
    writeJson(res, 200, {
      ok: true,
      symbol: requestedSymbol,
      interval,
      ...data
    });
  } catch (error) {
    writeJson(res, 502, {
      ok: false,
      symbol: requestedSymbol,
      interval,
      source: mapped.provider,
      error: error.message
    });
  }
}

function resolveRequest(url) {
  const parsed = new URL(url, "http://localhost");
  const pathname = decodeURIComponent(parsed.pathname === "/" ? "/index.html" : parsed.pathname);
  const target = normalize(join(root, pathname));
  if (!target.startsWith(root)) return null;
  return target;
}

const server = createServer((req, res) => {
  if ((req.url || "").startsWith("/api/")) {
    handleApi(req, res);
    return;
  }
  const target = resolveRequest(req.url || "/");
  if (!target || !existsSync(target) || !statSync(target).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  res.writeHead(200, {
    "content-type": mime[extname(target).toLowerCase()] || "application/octet-stream",
    "cache-control": "no-store"
  });
  createReadStream(target).pipe(res);
});

server.on("error", error => {
  if (error.code === "EADDRINUSE") {
    server.listen(0, "127.0.0.1");
    return;
  }
  throw error;
});

server.listen(requestedPort, "127.0.0.1", () => {
  const address = server.address();
  console.log(`TradingDesk Pro is available at http://127.0.0.1:${address.port}/index.html`);
});
