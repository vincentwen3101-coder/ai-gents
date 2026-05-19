import { readFileSync } from "node:fs";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)?.[1];

if (!script) {
  throw new Error("Inline script not found");
}

const requiredIds = [
  "priceChart", "indicatorChart", "watchlist", "screenerRows", "heatmap",
  "buyBtn", "sellBtn", "newAlertBtn", "orderRows", "fundamentalRows",
  "quantStrategy", "quantCapital", "quantFast", "quantSlow", "quantRsiLow",
  "quantRsiHigh", "quantRisk", "quantFee", "quantSlippage", "quantFrequency",
  "runQuantBtn", "quantApplySignalBtn", "quantAutoBtn", "quantEquityChart",
  "quantSignalRows", "quantTradeRows", "quantNet", "quantSharpe",
  "quantScript", "quantScriptStatus", "quantTemplateBtn", "quantValidateBtn",
  "quantUseCustomBtn", "factorSearch", "factorCategory", "factorRows",
  "factorDetail", "factorCount",
  "usmartRail", "usmartTabs", "usmartSubtabs", "usmartQuickTradeBtn",
  "usmartSearch", "usmartIndexA", "usmartIndexB", "usmartGainers",
  "usmartLosers", "usmartVolume", "usmartIndustries", "usmartUpCount"
];

function createBrowserLikeContext() {
  const allIds = new Set(requiredIds);
  const idPattern = /id="([^"]+)"/g;
  let match;
  while ((match = idPattern.exec(html))) allIds.add(match[1]);

  const elements = new Map([...allIds].map(id => [id, new MockElement(id)]));
  elements.get("orderQty").value = "10";
  elements.get("chartType").value = "candles";
  elements.get("orderType").value = "Market";
  elements.get("quantStrategy").value = "ma-cross";
  elements.get("quantCapital").value = "100000";
  elements.get("quantFast").value = "20";
  elements.get("quantSlow").value = "50";
  elements.get("quantRsiLow").value = "32";
  elements.get("quantRsiHigh").value = "68";
  elements.get("quantRisk").value = "25";
  elements.get("quantFee").value = "0.05";
  elements.get("quantSlippage").value = "0.03";
  elements.get("quantScript").value = "BUY WHEN maFast > maSlow AND rsi < 70\nSELL WHEN maFast < maSlow OR rsi > 76";
  elements.get("factorCategory").value = "all";
  elements.get("quantFrequency").value = "收盘确认";

  const document = {
    activeElement: null,
    documentElement: new MockElement("html"),
    body: new MockElement("body"),
    getElementById(id) {
      if (!elements.has(id)) {
        throw new Error(`Test DOM missing element: ${id}`);
      }
      return elements.get(id);
    },
    querySelector() {
      return new MockElement("query");
    },
    querySelectorAll() {
      return [new MockElement("query-1"), new MockElement("query-2")];
    },
    addEventListener() {},
    createElement() {
      return new MockElement("created");
    }
  };

  return {
    document,
    window: {
      devicePixelRatio: 1,
      innerWidth: 1440,
      addEventListener() {},
      setInterval() { return 0; },
      setTimeout() { return 0; },
      localStorage: {
        getItem() { throw new Error("file storage blocked"); },
        setItem() { throw new Error("file storage blocked"); }
      }
    },
    localStorage: {
      getItem() { return null; },
      setItem() {}
    },
    getComputedStyle() {
      return {
        getPropertyValue(name) {
          return {
            "--line-soft": "#1b2534",
            "--muted": "#92a0b3",
            "--green": "#22c55e",
            "--red": "#ef4444",
            "--blue": "#3b82f6",
            "--amber": "#f59e0b",
            "--cyan": "#22d3ee",
            "--violet": "#8b5cf6",
            "--line": "#253044"
          }[name] || "#ffffff";
        }
      };
    },
    Blob: class Blob {},
    URL: {
      createObjectURL() { return "blob:test"; },
      revokeObjectURL() {}
    },
    setInterval() { return 0; },
    setTimeout() { return 0; }
  };
}

function createCanvasContext() {
  return new Proxy({
    createLinearGradient() {
      return { addColorStop() {} };
    },
    measureText() {
      return { width: 10 };
    }
  }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => {};
    },
    set() {
      return true;
    }
  });
}

class MockElement {
  constructor(id) {
    this.id = id;
    this.dataset = {};
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
    this.placeholder = "";
    this.className = "";
    this.style = { setProperty() {} };
    this.classList = {
      add() {},
      remove() {},
      toggle() {},
      contains() { return false; }
    };
  }

  addEventListener() {}
  click() {}
  closest() { return null; }
  querySelector() { return new MockElement("nested"); }
  querySelectorAll() { return []; }
  getBoundingClientRect() {
    return { width: 1100, height: this.id === "indicatorChart" ? 148 : 540, left: 0, top: 0 };
  }
  getContext() {
    return createCanvasContext();
  }
}

for (const id of requiredIds) {
  if (!html.includes(`id="${id}"`)) {
    throw new Error(`Missing required DOM id: ${id}`);
  }
}

const context = createBrowserLikeContext();
const bootErrors = [];
const consoleMock = {
  error(error) {
    bootErrors.push(error);
  }
};
const app = new Function(
  "document",
  "window",
  "localStorage",
  "getComputedStyle",
  "Blob",
  "URL",
  "setInterval",
  "setTimeout",
  "console",
  `${script}
  return {
    readQuantSettings,
    runQuantModel,
    parseCustomStrategy
  };`
)(
  context.document,
  context.window,
  context.localStorage,
  context.getComputedStyle,
  context.Blob,
  context.URL,
  context.setInterval,
  context.setTimeout,
  consoleMock
);

if (bootErrors.length) {
  throw new Error(`Boot logged errors: ${bootErrors.map(error => error?.message || String(error)).join("; ")}`);
}

context.document.getElementById("quantStrategy").value = "unknown-strategy";
context.document.getElementById("quantCapital").value = "NaN";
context.document.getElementById("quantFast").value = "oops";
context.document.getElementById("quantSlow").value = "-3";
context.document.getElementById("quantRsiLow").value = "95";
context.document.getElementById("quantRsiHigh").value = "20";
context.document.getElementById("quantRisk").value = "400";
context.document.getElementById("quantFee").value = "-1";
context.document.getElementById("quantSlippage").value = "bad";

const normalized = app.readQuantSettings();

if (normalized.strategy !== "ma-cross") throw new Error("Quant strategy fallback failed");
if (normalized.capital !== 100000) throw new Error("Quant capital fallback failed");
if (normalized.fast !== 20) throw new Error("Quant fast fallback failed");
if (normalized.slow !== 21) throw new Error("Quant slow normalization failed");
if (normalized.rsiLow !== 19 || normalized.rsiHigh !== 20) throw new Error("RSI boundary normalization failed");
if (normalized.risk !== 1) throw new Error("Risk clamp failed");
if (normalized.fee !== 0) throw new Error("Fee clamp failed");
if (normalized.slippage !== 0) throw new Error("Slippage fallback failed");

const result = app.runQuantModel({ silent: true });
const requiredResultKeys = ["settings", "net", "finalValue", "sharpe", "maxDrawdown", "winRate", "trades", "signals", "equity", "latest"];
for (const key of requiredResultKeys) {
  if (!(key in result)) throw new Error(`Quant result missing key: ${key}`);
}

if (!Array.isArray(result.trades) || !Array.isArray(result.signals) || !Array.isArray(result.equity)) {
  throw new Error("Quant result arrays are not stable");
}

if (!result.latest || !["BUY", "SELL", "HOLD"].includes(result.latest.side)) {
  throw new Error("Quant latest signal shape is invalid");
}

const parsedCustom = app.parseCustomStrategy("BUY WHEN maFast > maSlow AND momentum > 0\nSELL WHEN maFast < maSlow OR rsi > 75");
if (parsedCustom.errors.length || parsedCustom.rules.length !== 2) {
  throw new Error("Custom strategy parser rejected a valid rule set");
}

context.document.getElementById("quantStrategy").value = "custom-script";
context.document.getElementById("quantScript").value = "BUY WHEN maFast > maSlow AND momentum > 0\nSELL WHEN maFast < maSlow OR rsi > 75";
const customResult = app.runQuantModel({ silent: true });
if (customResult.settings.strategy !== "custom-script") throw new Error("Custom strategy selection failed");
if (!Array.isArray(customResult.signals) || !Array.isArray(customResult.trades)) {
  throw new Error("Custom strategy result shape is invalid");
}

console.log("verify ok: syntax, required DOM, first render, event binding, quant normalization, custom strategy, and result shape passed");
