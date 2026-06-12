import {
  DRAFT_KEY,
  PREF_KEY,
  DEFAULT_N_THRESHOLD,
  SOIL_COLORS,
} from "./js/constants.js";
import {
  t,
  tValue,
  getLanguage,
  setLanguage,
  formatMissingItems,
  sectionStep,
} from "./js/i18n.js";
import {
  validateInput,
  normalizeData,
  buildModel,
  collectGlobalMissingItems,
} from "./js/model.js";
import { buildOutputs } from "./js/outputs.js";
import { getSampleData, sampleSoil } from "./js/samples.js";
import {
  parseOptionalNumber,
  parseNumber,
  escapeHtml,
  formatMaybeNumber,
  debounce,
} from "./js/utils.js";

const systemThemeMedia = window.matchMedia("(prefers-color-scheme: dark)");

const dom = {};
  language: "ja",
  theme: "auto",
  latestResult: null,
  hasRunAnalysis: false,
};

document.addEventListener("DOMContentLoaded", () => {
  bindDom();
  restorePreferences();
  applyTheme(state.theme);
  renderStaticText();
  attachEvents();
  const restored = restoreDraft();
  if (!restored) {
    applyDefaultFieldValues();
    initializeTables();
  }
  renderIdleState();
});

function bindDom() {
  dom.heroScopeList = document.querySelector("#heroScopeList");
  dom.manualContent = document.querySelector("#manualContent");
  dom.layerTableBody = document.querySelector("#layerTableBody");
  dom.nValueTableBody = document.querySelector("#nValueTableBody");
  dom.layerRowTemplate = document.querySelector("#layerRowTemplate");
  dom.nValueRowTemplate = document.querySelector("#nValueRowTemplate");
  dom.precheckSummary = document.querySelector("#precheckSummary");
  dom.warningList = document.querySelector("#warningList");
  dom.stratigraphyChart = document.querySelector("#stratigraphyChart");
  dom.nValueChart = document.querySelector("#nValueChart");
  dom.resultTableBody = document.querySelector("#resultTableBody");
  dom.aiResponse = document.querySelector("#aiResponse");
  dom.jsonOutput = document.querySelector("#jsonOutput");
  dom.reportOutput = document.querySelector("#reportOutput");
  dom.addLayerButton = document.querySelector("#addLayerButton");
  dom.addNValueButton = document.querySelector("#addNValueButton");
  dom.loadSampleButton = document.querySelector("#loadSampleButton");
  dom.clearButton = document.querySelector("#clearButton");
  dom.analyzeButton = document.querySelector("#analyzeButton");
  dom.downloadJsonButton = document.querySelector("#downloadJsonButton");
  dom.downloadCsvButton = document.querySelector("#downloadCsvButton");
  dom.copyPromptButton = document.querySelector("#copyPromptButton");
  dom.printButton = document.querySelector("#printButton");
  dom.languageSwitcher = document.querySelector("#languageSwitcher");
  dom.themeSwitcher = document.querySelector("#themeSwitcher");
  dom.favicon = document.querySelector("#appFavicon");
  dom.metaDescription = document.querySelector('meta[name="description"]');
  dom.metaThemeColor = document.querySelector('meta[name="theme-color"]');
}

function attachEvents() {
  dom.addLayerButton.addEventListener("click", () => addLayerRow());
  dom.addNValueButton.addEventListener("click", () => addNValueRow());
  dom.loadSampleButton.addEventListener("click", () => loadSampleData());
  dom.clearButton.addEventListener("click", clearAllInputs);
  dom.analyzeButton.addEventListener("click", runAnalysis);
  dom.languageSwitcher.addEventListener("change", handleLanguageChange);
  dom.themeSwitcher.addEventListener("change", handleThemeChange);
  dom.downloadJsonButton.addEventListener("click", downloadJson);
  dom.downloadCsvButton.addEventListener("click", downloadCsv);
  dom.copyPromptButton.addEventListener("click", copyPrompt);
  dom.printButton.addEventListener("click", () => window.print());
  document.body.addEventListener("click", handleRowRemoval);
  document.body.addEventListener("input", debounce(() => persistDraft(), 120));
  document.body.addEventListener("change", debounce(() => persistDraft(), 120));
  systemThemeMedia.addEventListener("change", () => {
    if (state.theme === "auto") {
      applyTheme("auto");
      if (state.hasRunAnalysis) {
        runAnalysis();
      }
    }
  });
}

function handleLanguageChange(event) {
  setLanguage(event.target.value);
  persistPreferences();
  renderStaticText();
  if (state.hasRunAnalysis) {
    runAnalysis();
  } else {
    renderIdleState();
  }
}

function handleThemeChange(event) {
  state.theme = event.target.value;
  persistPreferences();
  applyTheme(state.theme);
  if (state.hasRunAnalysis) {
    runAnalysis();
  }
}

function restorePreferences() {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (!raw) {
      dom.languageSwitcher.value = "ja";
      dom.themeSwitcher.value = "auto";
      return;
    }
    const prefs = JSON.parse(raw);
    setLanguage(prefs.language || "ja");
    state.theme = prefs.theme || "auto";
  } catch (error) {
    console.error("Failed to restore preferences", error);
    setLanguage("ja");
    state.theme = "auto";
  }
  dom.languageSwitcher.value = getLanguage();
  dom.themeSwitcher.value = state.theme;
}

function persistPreferences() {
  window.localStorage.setItem(
    PREF_KEY,
    JSON.stringify({
      language: getLanguage(),
      theme: state.theme,
    })
  );
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const effectiveTheme = getEffectiveTheme(theme);
  document.documentElement.dataset.colorMode = effectiveTheme;
  dom.favicon.href = effectiveTheme === "dark" ? "./favicon-dark.svg" : "./favicon-light.svg";
  dom.metaThemeColor.setAttribute("content", effectiveTheme === "dark" ? "#111823" : "#efe5d7");
}

function getEffectiveTheme(theme) {
  if (theme === "dark" || theme === "light") {
    return theme;
  }
  return systemThemeMedia.matches ? "dark" : "light";
}

function renderStaticText() {
  const meta = tValue("meta");
  document.documentElement.lang = getLanguage();
  document.title = meta.title;
  dom.metaDescription.setAttribute("content", meta.description);

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
  });
  renderHeroScope();
  renderManual();
  localizeExistingRows();
  if (!state.hasRunAnalysis) {
    dom.copyPromptButton.textContent = t("buttons.copyPrompt");
  }
}

function renderHeroScope() {
  dom.heroScopeList.innerHTML = tValue("hero.scopeItems")
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
}

function renderManual() {
  dom.manualContent.innerHTML = tValue("manual.cards")
    .map(
      (card) => `
        <article class="manual-card">
          <h3>${escapeHtml(card.title)}</h3>
          <p>${escapeHtml(card.body)}</p>
          <ul>${card.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}</ul>
        </article>
      `
    )
    .join("");
}

function renderIdleState() {
  dom.precheckSummary.textContent = t("states.precheckWaiting");
  dom.warningList.innerHTML = `<div class="info-item">${escapeHtml(t("messages.noWarnings"))}</div>`;
  dom.resultTableBody.innerHTML = `<tr><td colspan="15" class="empty-cell">${escapeHtml(
    t("states.resultWaiting")
  )}</td></tr>`;
  dom.aiResponse.textContent = t("states.aiResponseWaiting");
  dom.jsonOutput.textContent = t("messages.jsonWaiting");
  dom.reportOutput.textContent = t("states.reportWaiting");
  dom.stratigraphyChart.innerHTML = `<p class="empty-state">${escapeHtml(
    t("states.stratigraphyWaiting")
  )}</p>`;
  dom.nValueChart.innerHTML = `<p class="empty-state">${escapeHtml(t("states.nChartWaiting"))}</p>`;
  setOutputButtons(false);
}

function initializeTables() {
  addLayerRow({ layer_id: "L1", soil_name: sampleSoil("sand"), thickness: 1.5, unit_weight: 18.0 });
  addLayerRow({ layer_id: "L2", soil_name: sampleSoil("sand"), thickness: 2.0, unit_weight: 18.5 });
  addNValueRow({ depth: 1.0, n: 5 });
  addNValueRow({ depth: 2.5, n: 8 });
}

function applyDefaultFieldValues() {
  setValue("projectName", "liquefaction_model_project");
  setValue("groundwaterLevel", "3.0");
  setValue("waterLevelBasis", "user_input");
  setValue("nThreshold", String(DEFAULT_N_THRESHOLD));
  setValue("calculationMethod", "PreliminaryScreeningOnly");
  setValue("seasonalConsideration", "unchecked");
}

function addLayerRow(values = {}) {
  const fragment = dom.layerRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
  localizeLayerRow(row);
  dom.layerTableBody.appendChild(row);
}

function addNValueRow(values = {}) {
  const fragment = dom.nValueRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
  localizeNValueRow(row);
  dom.nValueTableBody.appendChild(row);
}

function setRowValues(row, values) {
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (values[key] !== undefined && values[key] !== null) {
      input.value = values[key];
    }
  });
}

function localizeExistingRows() {
  dom.layerTableBody.querySelectorAll("tr").forEach((row) => localizeLayerRow(row));
  dom.nValueTableBody.querySelectorAll("tr").forEach((row) => localizeNValueRow(row));
}

function localizeLayerRow(row) {
  const placeholders = {
    layer_id: t("placeholders.layerId"),
    soil_name: t("placeholders.soilName"),
    thickness: t("placeholders.thickness"),
    unit_weight: t("placeholders.unitWeight"),
    fc: t("placeholders.optional"),
    ip: t("placeholders.optional"),
    d50: t("placeholders.optional"),
    d10: t("placeholders.optional"),
    geological_age: t("placeholders.geologicalAge"),
    note: t("placeholders.rowNote"),
  };
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (placeholders[key]) {
      input.setAttribute("placeholder", placeholders[key]);
    }
  });
  row.querySelector("[data-remove-row]").textContent = t("buttons.delete");
}

function localizeNValueRow(row) {
  const placeholders = {
    depth: t("placeholders.depth"),
    n: t("placeholders.nValue"),
    note: t("placeholders.rowNote"),
  };
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (placeholders[key]) {
      input.setAttribute("placeholder", placeholders[key]);
    }
  });
  row.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  row.querySelector("[data-remove-row]").textContent = t("buttons.delete");
}

function handleRowRemoval(event) {
  const trigger = event.target.closest("[data-remove-row]");
  if (!trigger) {
    return;
  }
  const tbody = trigger.closest("tbody");
  if (!tbody) {
    return;
  }
  if (tbody.children.length === 1) {
    tbody.querySelectorAll("[data-field]").forEach((input) => {
      input.value = "";
    });
  } else {
    trigger.closest("tr").remove();
  }
  persistDraft();
}

function collectFormData() {
  return {
    project: {
      projectName: valueOf("projectName"),
      siteName: valueOf("siteName"),
      boreholeId: valueOf("boreholeId"),
      groundElevation: parseOptionalNumber(valueOf("groundElevation")),
      projectNote: valueOf("projectNote"),
      groundwaterLevel: parseNumber(valueOf("groundwaterLevel")),
      waterLevelBasis: valueOf("waterLevelBasis"),
      observationDate: valueOf("observationDate"),
      seasonalConsideration: valueOf("seasonalConsideration"),
      calculationMethod: valueOf("calculationMethod"),
      nThreshold: parseOptionalNumber(valueOf("nThreshold")) || DEFAULT_N_THRESHOLD,
      designHorizontalCoefficient: parseOptionalNumber(valueOf("designHorizontalCoefficient")),
      maxAcceleration: parseOptionalNumber(valueOf("maxAcceleration")),
      magnitude: parseOptionalNumber(valueOf("magnitude")),
      regionalFactor: parseOptionalNumber(valueOf("regionalFactor")),
      groundType: valueOf("groundType"),
      assumptionNote: valueOf("assumptionNote"),
    },
    layers: rowsToObjects(dom.layerTableBody),
    nValues: rowsToObjects(dom.nValueTableBody),
  };
}

function rowsToObjects(tbody) {
  return [...tbody.querySelectorAll("tr")]
    .map((row) => {
      const object = {};
      row.querySelectorAll("[data-field]").forEach((input) => {
        object[input.dataset.field] = input.value.trim();
      });
      return object;
    })
    .filter((row) => Object.values(row).some((value) => value !== ""));
}

function runAnalysis() {
  state.hasRunAnalysis = true;
  const data = collectFormData();
  const validation = validateInput(data);

  if (validation.errors.length > 0) {
    renderPrecheck(validation, null);
    renderWarnings(validation.errors, validation.warnings);
    dom.resultTableBody.innerHTML = `<tr><td colspan="15" class="empty-cell">${escapeHtml(
      t("messages.fixErrorsToRender")
    )}</td></tr>`;
    dom.aiResponse.textContent = [
      t("messages.aiChecked"),
      t("messages.precheckFixErrors"),
      ...validation.errors.map((error) => `- ${error}`),
    ].join("\n");
    dom.jsonOutput.textContent = JSON.stringify({ errors: validation.errors }, null, 2);
    dom.reportOutput.textContent = t("messages.fixErrorsToRender");
    dom.stratigraphyChart.innerHTML = `<p class="empty-state">${escapeHtml(
      t("messages.fixErrorsToRender")
    )}</p>`;
    dom.nValueChart.innerHTML = `<p class="empty-state">${escapeHtml(
      t("messages.fixErrorsToRender")
    )}</p>`;
    setOutputButtons(false);
    state.latestResult = null;
    return;
  }

  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  const result = buildOutputs(normalized, modeled, validation.warnings);
  state.latestResult = result;

  renderPrecheck(validation, result);
  renderWarnings(result.errors, result.warnings);
  renderResultTable(result.model.layers);
  renderStratigraphy(result.model.layers, result.meta.maxDepth, normalized.project.groundwaterLevel);
  renderNValueChart(normalized.nValues, result.meta.maxDepth, normalized.project.nThreshold);
  dom.aiResponse.textContent = result.aiResponse;
  dom.jsonOutput.textContent = result.jsonText;
  dom.reportOutput.textContent = result.reportText;
  setOutputButtons(true);
}

function renderPrecheck(validation, result) {
  if (!result) {
    dom.precheckSummary.textContent = [
      t("messages.aiChecked"),
      t("messages.precheckFixErrors"),
      ...validation.errors.map((error) => `- ${error}`),
    ].join("\n");
    return;
  }

  const candidateCount = result.model.layers.filter((layer) => layer.candidate).length;
  const missingItems = collectGlobalMissingItems(result.model.layers, result.project);
  const lines = [
    t("messages.aiChecked"),
    t("messages.aiAvailable"),
    "1. " + sectionStep("layerModel"),
    "2. " + sectionStep("saturationSplit"),
    "3. " + sectionStep("nAssignment"),
    "4. " + sectionStep("candidateExtraction"),
    t("messages.precheckLine5"),
    "",
    t("messages.candidateCount", { count: candidateCount }),
  ];
  lines.push(
    missingItems.length > 0
      ? t("messages.missingForFL", { items: formatMissingItems(missingItems) })
      : t("messages.missingItemsResolved")
  );
  dom.precheckSummary.textContent = lines.join("\n");
}

function renderWarnings(errors, warnings) {
  const items = [];
  errors.forEach((message) => items.push({ kind: "warning", message }));
  warnings.forEach((message) => items.push({ kind: "info", message }));
  if (items.length === 0) {
    dom.warningList.innerHTML = `<div class="info-item">${escapeHtml(t("messages.noWarnings"))}</div>`;
    return;
  }
  dom.warningList.innerHTML = items
    .map(
      (item) =>
        `<div class="${item.kind === "warning" ? "warning-item" : "info-item"}">${escapeHtml(
          item.message
        )}</div>`
    )
    .join("");
}

function renderResultTable(layers) {
  dom.resultTableBody.innerHTML = layers
    .map((layer) => {
      const candidateChip = layer.candidate
        ? `<span class="status-chip candidate">${escapeHtml(t("candidateLabel.yes"))}</span>`
        : `<span class="status-chip outside">${escapeHtml(t("candidateLabel.no"))}</span>`;
      const statusClass =
        layer.liquefaction_screening_status === "possible"
          ? "ready"
          : layer.liquefaction_screening_status === "outside"
            ? "outside"
            : layer.liquefaction_screening_status === "candidate"
              ? "candidate"
              : "hold";

      return `
        <tr>
          <td>${escapeHtml(layer.layer_id)}</td>
          <td>${layer.top_depth_m.toFixed(2)}</td>
          <td>${layer.bottom_depth_m.toFixed(2)}</td>
          <td>${layer.thickness_m.toFixed(2)}</td>
          <td>${escapeHtml(layer.soil_name)}</td>
          <td>${escapeHtml(layer.soil_classification_label)}</td>
          <td>${escapeHtml(layer.saturation_label)}</td>
          <td>${formatMaybeNumber(layer.representative_n)}</td>
          <td>${formatMaybeNumber(layer.min_n)}</td>
          <td>${formatMaybeNumber(layer.total_overburden_kn_m2)}</td>
          <td>${formatMaybeNumber(layer.effective_overburden_kn_m2)}</td>
          <td>${candidateChip}</td>
          <td><span class="status-chip ${statusClass}">${escapeHtml(
            layer.liquefaction_screening_status_label
          )}</span></td>
          <td>${escapeHtml(layer.missing_items_labels.join(", ") || "-")}</td>
          <td>${escapeHtml(layer.notes.join(" / ") || "-")}</td>
        </tr>
      `;
    })
    .join("");
}

function renderStratigraphy(layers, maxDepth, groundwaterLevel) {
  const palette = chartPalette();
  const width = 540;
  const height = 560;
  const margin = { top: 30, right: 120, bottom: 26, left: 86 };
  const columnWidth = 116;
  const usableHeight = height - margin.top - margin.bottom;
  const scaleY = (depth) => margin.top + (depth / maxDepth) * usableHeight;

  const depthGuides = Array.from({ length: Math.floor(maxDepth) + 1 }, (_, value) => value)
    .map((value) => {
      const y = scaleY(value);
      return `
        <g>
          <line x1="${margin.left - 8}" y1="${y}" x2="${margin.left + columnWidth + 8}" y2="${y}" stroke="${palette.grid}" stroke-width="1"></line>
          <text x="${margin.left - 16}" y="${y + 4}" text-anchor="end" font-size="11" fill="${palette.muted}">${value}m</text>
        </g>
      `;
    })
    .join("");

  const blocks = layers
    .map((layer) => {
      const y = scaleY(layer.top_depth_m);
      const rectHeight = Math.max(10, scaleY(layer.bottom_depth_m) - y);
      const fill = SOIL_COLORS[layer.soil_classification] || SOIL_COLORS.unknown;
      const stroke = layer.candidate ? palette.candidateStroke : palette.label;
      const dash = layer.candidate ? "" : 'stroke-dasharray="4 3"';
      const label = `${layer.layer_id} ${layer.soil_name} ${layer.saturation_label}`;
      return `
        <g>
          <rect x="${margin.left}" y="${y}" width="${columnWidth}" height="${rectHeight}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5" ${dash}></rect>
          <text x="${margin.left + columnWidth + 18}" y="${y + rectHeight / 2}" dominant-baseline="middle" font-size="12" fill="${palette.text}">${escapeHtml(
            label
          )}</text>
        </g>
      `;
    })
    .join("");

  const groundwaterLine =
    Number.isFinite(groundwaterLevel) && groundwaterLevel >= 0 && groundwaterLevel <= maxDepth
      ? `
        <line x1="${margin.left - 18}" y1="${scaleY(groundwaterLevel)}" x2="${margin.left + columnWidth + 18}" y2="${scaleY(
          groundwaterLevel
        )}" stroke="${palette.water}" stroke-width="3"></line>
        <text x="${margin.left + columnWidth + 28}" y="${scaleY(groundwaterLevel) - 8}" fill="${palette.water}" font-size="12">${escapeHtml(
          t("messages.groundwaterLine", { depth: groundwaterLevel })
        )}</text>
      `
      : "";

  dom.stratigraphyChart.innerHTML = `
    <svg class="stratigraphy-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(
      t("sections.stratigraphy")
    )}">
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="${palette.bg}"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="${palette.text}">${escapeHtml(t("sections.stratigraphy"))}</text>
      <text x="${margin.left}" y="${height - 8}" font-size="12" fill="${palette.muted}">${escapeHtml(
        t("messages.chartCandidateCaption")
      )}</text>
      ${depthGuides}
      ${blocks}
      ${groundwaterLine}
    </svg>
  `;
}

function renderNValueChart(nValues, maxDepth, threshold) {
  const palette = chartPalette();
  const width = 620;
  const height = 560;
  const margin = { top: 30, right: 26, bottom: 46, left: 76 };
  const usableHeight = height - margin.top - margin.bottom;
  const usableWidth = width - margin.left - margin.right;
  const maxN = Math.max(30, ...nValues.map((entry) => entry.n || 0), threshold + 5);
  const scaleX = (value) => margin.left + (value / maxN) * usableWidth;
  const scaleY = (depth) => margin.top + (depth / maxDepth) * usableHeight;

  const depthGuides = Array.from({ length: Math.floor(maxDepth) + 1 }, (_, value) => value)
    .map((value) => {
      const y = scaleY(value);
      return `
        <g>
          <line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" stroke="${palette.grid}" stroke-width="1"></line>
          <text x="${margin.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="${palette.muted}">${value}m</text>
        </g>
      `;
    })
    .join("");

  const xGuides = Array.from({ length: Math.floor(maxN / 5) + 1 }, (_, value) => value * 5)
    .map((value) => {
      const x = scaleX(value);
      return `
        <g>
          <line x1="${x}" y1="${margin.top}" x2="${x}" y2="${height - margin.bottom}" stroke="${palette.gridSoft}" stroke-width="1"></line>
          <text x="${x}" y="${height - margin.bottom + 20}" text-anchor="middle" font-size="11" fill="${palette.muted}">${value}</text>
        </g>
      `;
    })
    .join("");

  const points = nValues.map((entry) => `${scaleX(entry.n)},${scaleY(entry.depth)}`).join(" ");
  const circles = nValues
    .map((entry) => {
      const fill = entry.n > threshold ? palette.candidateStroke : palette.water;
      return `
        <g>
          <circle cx="${scaleX(entry.n)}" cy="${scaleY(entry.depth)}" r="5.5" fill="${fill}"></circle>
          <text x="${scaleX(entry.n) + 8}" y="${scaleY(entry.depth) - 8}" font-size="11" fill="${palette.text}">N=${entry.n}</text>
        </g>
      `;
    })
    .join("");

  dom.nValueChart.innerHTML = `
    <svg class="nvalue-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(
      t("sections.nChart")
    )}">
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="${palette.bg}"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="${palette.text}">${escapeHtml(t("sections.nChart"))}</text>
      ${depthGuides}
      ${xGuides}
      <line x1="${scaleX(threshold)}" y1="${margin.top}" x2="${scaleX(threshold)}" y2="${height - margin.bottom}" stroke="${palette.threshold}" stroke-width="3" stroke-dasharray="6 4"></line>
      <text x="${scaleX(threshold) + 8}" y="${margin.top + 16}" font-size="11" fill="${palette.threshold}">${escapeHtml(
        t("messages.thresholdLabel", { value: threshold })
      )}</text>
      <polyline fill="none" stroke="${palette.water}" stroke-width="2.5" points="${points}"></polyline>
      ${circles}
      <text x="${width / 2}" y="${height - 8}" text-anchor="middle" font-size="12" fill="${palette.muted}">${escapeHtml(
        t("table.nValue")
      )}</text>
    </svg>
  `;
}

function chartPalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    bg: styles.getPropertyValue("--chart-bg").trim(),
    grid: styles.getPropertyValue("--chart-grid").trim(),
    gridSoft: styles.getPropertyValue("--chart-grid-soft").trim(),
    text: styles.getPropertyValue("--chart-text").trim(),
    muted: styles.getPropertyValue("--chart-muted").trim(),
    water: styles.getPropertyValue("--water-line").trim(),
    threshold: styles.getPropertyValue("--chart-threshold").trim(),
    label: styles.getPropertyValue("--chart-text").trim(),
    candidateStroke: styles.getPropertyValue("--earth").trim(),
  };
}

function persistDraft() {
  window.localStorage.setItem(
    DRAFT_KEY,
    JSON.stringify({
      ...collectPlainFields(),
      layers: rowsToObjects(dom.layerTableBody),
      nValues: rowsToObjects(dom.nValueTableBody),
    })
  );
}

function restoreDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return false;
    }
    const draft = JSON.parse(raw);
    applyDefaultFieldValues();
    Object.entries(draft).forEach(([key, value]) => {
      const element = document.querySelector(`#${key}`);
      if (element && typeof value !== "object") {
        element.value = value ?? "";
      }
    });
    dom.layerTableBody.innerHTML = "";
    dom.nValueTableBody.innerHTML = "";
    if (draft.layers?.length) {
      draft.layers.forEach((layer) => addLayerRow(layer));
    } else {
      initializeTables();
    }
    if (draft.nValues?.length) {
      draft.nValues.forEach((entry) => addNValueRow(entry));
    }
    return true;
  } catch (error) {
    console.error("Failed to restore draft", error);
    return false;
  }
}

function collectPlainFields() {
  const ids = [
    "projectName",
    "siteName",
    "boreholeId",
    "groundElevation",
    "projectNote",
    "groundwaterLevel",
    "waterLevelBasis",
    "observationDate",
    "seasonalConsideration",
    "calculationMethod",
    "nThreshold",
    "designHorizontalCoefficient",
    "maxAcceleration",
    "magnitude",
    "regionalFactor",
    "groundType",
    "assumptionNote",
  ];
  return Object.fromEntries(ids.map((id) => [id, valueOf(id)]));
}

function clearAllInputs() {
  window.localStorage.removeItem(DRAFT_KEY);
  document.querySelectorAll("input").forEach((input) => {
    if (input.type !== "button") {
      input.value = "";
    }
  });
  document.querySelectorAll("select").forEach((select) => {
    if (!select.dataset.persistent) {
      select.selectedIndex = 0;
    }
  });
  dom.layerTableBody.innerHTML = "";
  dom.nValueTableBody.innerHTML = "";
  applyDefaultFieldValues();
  initializeTables();
  renderIdleState();
  dom.precheckSummary.textContent = t("messages.clearDone");
  state.latestResult = null;
  state.hasRunAnalysis = false;
}

function loadSampleData() {
  window.localStorage.removeItem(DRAFT_KEY);
  const sample = getSampleData();
  Object.entries(sample).forEach(([key, value]) => {
    const element = document.querySelector(`#${key}`);
    if (element && typeof value !== "object") {
      element.value = value;
    }
  });
  dom.layerTableBody.innerHTML = "";
  sample.layers.forEach((layer) => addLayerRow(layer));
  dom.nValueTableBody.innerHTML = "";
  sample.nValues.forEach((entry) => addNValueRow(entry));
  persistDraft();
}

function downloadJson() {
  if (!state.latestResult) {
    return;
  }
  downloadFile(
    `${state.latestResult.project.project_name || "liquefaction-model"}.json`,
    `${state.latestResult.jsonText}\n`,
    "application/json"
  );
}

function downloadCsv() {
  if (!state.latestResult) {
    return;
  }
  downloadFile(
    `${state.latestResult.project.project_name || "liquefaction-model"}.csv`,
    state.latestResult.csvText,
    "text/csv;charset=utf-8"
  );
}

async function copyPrompt() {
  if (!state.latestResult) {
    return;
  }
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(state.latestResult.aiPrompt);
    dom.copyPromptButton.textContent = t("buttons.copied");
  } catch (error) {
    console.error("Failed to copy AI prompt", error);
    dom.copyPromptButton.textContent = t("buttons.copyFailed");
    window.alert(t("messages.copyPromptFailed"));
  } finally {
    window.setTimeout(() => {
      dom.copyPromptButton.textContent = t("buttons.copyPrompt");
    }, 1600);
  }
}

function setOutputButtons(enabled) {
  dom.downloadJsonButton.disabled = !enabled;
  dom.downloadCsvButton.disabled = !enabled;
  dom.copyPromptButton.disabled = !enabled;
  dom.printButton.disabled = !enabled;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function valueOf(id) {
  return document.querySelector(`#${id}`)?.value.trim() ?? "";
}

function setValue(id, value) {
  const element = document.querySelector(`#${id}`);
  if (element) {
    element.value = value;
  }
}
