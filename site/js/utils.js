export function parseOptionalNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function round(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function unique(list) {
  return [...new Set(list)];
}

export function formatMaybeNumber(value) {
  return Number.isFinite(value) ? String(round(value, 2)) : "-";
}

export function formatModelDepth(value, maxDecimals = 3) {
  if (!Number.isFinite(value)) {
    return "-";
  }
  const normalized = Object.is(value, -0) ? 0 : value;
  const fixed = normalized.toFixed(maxDecimals);
  if (!fixed.includes(".")) {
    return fixed;
  }
  const [integerPart, decimalPart] = fixed.split(".");
  const retainedDecimals = decimalPart.replace(/0+$/, "").padEnd(2, "0");
  return `${integerPart}.${retainedDecimals}`;
}

export function csvEscape(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r\n]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildAxisTicks(maxValue, maxTicks = 11) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return [];
  }

  const requestedLimit = Number.isFinite(maxTicks) ? Math.floor(maxTicks) : 11;
  const tickLimit = Math.min(Math.max(requestedLimit, 0), 1000);
  if (tickLimit === 0) {
    return [];
  }
  if (tickLimit === 1) {
    return [0];
  }

  const rawStep = maxValue / (tickLimit - 1);
  if (!Number.isFinite(rawStep) || rawStep <= 0) {
    return [0, maxValue];
  }

  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalizedStep = rawStep / magnitude;
  const multiplier = normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10;
  const step = multiplier * magnitude;
  if (!Number.isFinite(step) || step <= 0) {
    return [0, maxValue];
  }

  const regularTickCount = Math.min(Math.floor(maxValue / step) + 1, tickLimit);
  const ticks = Array.from({ length: regularTickCount }, (_, index) =>
    Number((index * step).toPrecision(12))
  );
  const lastTick = ticks.at(-1);
  if (ticks.length < tickLimit && maxValue - lastTick > Math.abs(maxValue) * Number.EPSILON) {
    ticks.push(maxValue);
  }
  return ticks;
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function nearlyEqual(a, b, epsilon = 1e-6) {
  return Math.abs(a - b) <= epsilon;
}

export function containsSandAndClay(value) {
  return /(砂|sand)/i.test(value) && /(粘|clay)/i.test(value);
}

export function debounce(callback, delay) {
  let timerId = 0;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => callback(...args), delay);
  };
}
