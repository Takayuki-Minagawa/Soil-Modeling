import {
  DRAFT_KEY,
  PREF_KEY,
  DEFAULT_N_THRESHOLD,
  N_VALUE_SPECIAL_I18N_KEYS,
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
  formatModelDepth,
  debounce,
  buildAxisTicks,
} from "./js/utils.js";
import {
  MAX_DRAFT_ROWS,
  MAX_DRAFT_VALUE_LENGTH,
  isPlainObject,
  readJsonStorage,
  readJsonStorageResult,
  writeJsonStorage,
  removeStorageItem,
  isValidDraftStorage,
} from "./js/storage.js";
import { decideDraftRestore, decideDraftReplacement } from "./js/draft-state.js";

const systemThemeMedia = window.matchMedia("(prefers-color-scheme: dark)");
const storageProvider = () => window.localStorage;
const VALID_THEMES = new Set(["auto", "light", "dark"]);
const PLAIN_FIELD_IDS = [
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
const LAYER_FIELD_KEYS = [
  "layer_id",
  "soil_name",
  "thickness",
  "unit_weight",
  "fc",
  "ip",
  "d50",
  "d10",
  "geological_age",
  "note",
];
const N_VALUE_FIELD_KEYS = ["depth", "n", "special", "note"];
const dom = {};
const state = {
  theme: "auto",
  latestResult: null,
  hasRunAnalysis: false,
  resultsAreStale: false,
  inputRevision: 0,
  analysisRevision: null,
  appStatus: null,
  draftRestoreBlocked: false,
  draftBlockStatusKey: null,
};
const persistDraftDebounced = debounce(() => persistDraft(), 120);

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
  dom.precheckSummary.tabIndex = -1;
  dom.appStatus = document.querySelector("#appStatus");
  dom.replaceDraftButton = document.querySelector("#replaceDraftButton");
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
  applyDraftValueLimits(document);
  applyDraftValueLimits(dom.layerRowTemplate.content);
  applyDraftValueLimits(dom.nValueRowTemplate.content);
}

function attachEvents() {
  dom.addLayerButton.addEventListener("click", () =>
    addLayerRow({}, { invalidate: true, focus: true })
  );
  dom.addNValueButton.addEventListener("click", () =>
    addNValueRow({}, { invalidate: true, focus: true })
  );
  dom.loadSampleButton.addEventListener("click", () => loadSampleData());
  dom.clearButton.addEventListener("click", clearAllInputs);
  dom.replaceDraftButton.addEventListener("click", replaceBlockedDraft);
  dom.analyzeButton.addEventListener("click", runAnalysis);
  dom.languageSwitcher.addEventListener("change", handleLanguageChange);
  dom.themeSwitcher.addEventListener("change", handleThemeChange);
  dom.downloadJsonButton.addEventListener("click", downloadJson);
  dom.downloadCsvButton.addEventListener("click", downloadCsv);
  dom.copyPromptButton.addEventListener("click", copyPrompt);
  dom.printButton.addEventListener("click", () => window.print());
  document.body.addEventListener("click", handleRowRemoval);
  document.body.addEventListener("beforeinput", handleDraftBeforeInput);
  document.body.addEventListener("paste", handleDraftPaste);
  document.body.addEventListener("input", handleDraftMutation);
  document.body.addEventListener("change", handleDraftMutation);
  systemThemeMedia.addEventListener("change", () => {
    if (state.theme === "auto") {
      applyTheme("auto");
      if (hasCurrentResult()) {
        runAnalysis();
      }
    }
  });
}

function handleDraftMutation(event) {
  const target = event.target;
  if (!(target instanceof Element) || target.closest("[data-persistent='true']")) {
    return;
  }
  const valueWasLimited = enforceDraftValueLimit(target);
  if (target.matches('[data-field="layer_id"], [data-field="depth"]')) {
    localizeChangedRow(target);
  }
  invalidateAnalysis();
  if (valueWasLimited) {
    showAppStatus("states.draftLimit", draftLimitParams(), {
      code: "draft-limit",
      tone: "warning",
    });
  }
  persistDraftDebounced();
}

function handleDraftPaste(event) {
  const target = event.target;
  if (
    !(target instanceof HTMLInputElement) ||
    target.type !== "text" ||
    target.closest("[data-persistent='true']")
  ) {
    return;
  }
  const pastedText = event.clipboardData?.getData("text") ?? "";
  const selectionStart = target.selectionStart ?? target.value.length;
  const selectionEnd = target.selectionEnd ?? selectionStart;
  const projectedLength = target.value.length - (selectionEnd - selectionStart) + pastedText.length;
  if (projectedLength <= MAX_DRAFT_VALUE_LENGTH) {
    return;
  }
  event.preventDefault();
  showAppStatus("states.draftLimit", draftLimitParams(), {
    code: "draft-limit",
    tone: "warning",
  });
}

function handleDraftBeforeInput(event) {
  const target = event.target;
  if (
    !(target instanceof HTMLInputElement) ||
    target.type !== "text" ||
    target.closest("[data-persistent='true']") ||
    typeof event.inputType !== "string" ||
    !event.inputType.startsWith("insert") ||
    typeof event.data !== "string"
  ) {
    return;
  }
  const selectionStart = target.selectionStart ?? target.value.length;
  const selectionEnd = target.selectionEnd ?? selectionStart;
  const projectedLength = target.value.length - (selectionEnd - selectionStart) + event.data.length;
  if (projectedLength <= MAX_DRAFT_VALUE_LENGTH) {
    return;
  }
  event.preventDefault();
  showAppStatus("states.draftLimit", draftLimitParams(), {
    code: "draft-limit",
    tone: "warning",
  });
}

function applyDraftValueLimits(root) {
  root.querySelectorAll('input[type="text"]').forEach((input) => {
    input.maxLength = MAX_DRAFT_VALUE_LENGTH;
  });
}

function enforceDraftValueLimit(target) {
  if (!("value" in target) || typeof target.value !== "string") {
    return false;
  }
  if (target.value.length <= MAX_DRAFT_VALUE_LENGTH) {
    return false;
  }
  target.value = target.value.slice(0, MAX_DRAFT_VALUE_LENGTH);
  return true;
}

function handleLanguageChange(event) {
  setLanguage(event.target.value);
  persistPreferences();
  renderStaticText();
  refreshAppStatus();
  if (hasCurrentResult()) {
    runAnalysis();
  } else if (state.resultsAreStale) {
    renderStaleState();
  } else if (state.hasRunAnalysis) {
    runAnalysis();
  } else {
    renderIdleState();
  }
}

function handleThemeChange(event) {
  state.theme = VALID_THEMES.has(event.target.value) ? event.target.value : "auto";
  dom.themeSwitcher.value = state.theme;
  persistPreferences();
  applyTheme(state.theme);
  if (hasCurrentResult()) {
    runAnalysis();
  }
}

function restorePreferences() {
  const prefs = readJsonStorage(storageProvider, PREF_KEY);
  const language = isPlainObject(prefs) && prefs.language === "en" ? "en" : "ja";
  const theme = isPlainObject(prefs) && VALID_THEMES.has(prefs.theme) ? prefs.theme : "auto";
  setLanguage(language);
  state.theme = theme;
  dom.languageSwitcher.value = getLanguage();
  dom.themeSwitcher.value = state.theme;
}

function persistPreferences() {
  writeJsonStorage(
    storageProvider,
    PREF_KEY,
    {
      language: getLanguage(),
      theme: state.theme,
    }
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
  dom.resultTableBody.innerHTML = `<tr><td colspan="17" class="empty-cell">${escapeHtml(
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

function renderStaleState() {
  const message = t("states.resultsStale");
  dom.precheckSummary.textContent = message;
  dom.warningList.innerHTML = `<div class="info-item">${escapeHtml(message)}</div>`;
  dom.resultTableBody.innerHTML = `<tr><td colspan="17" class="empty-cell">${escapeHtml(
    message
  )}</td></tr>`;
  dom.aiResponse.textContent = message;
  dom.jsonOutput.textContent = JSON.stringify({ status: "results_stale" }, null, 2);
  dom.reportOutput.textContent = message;
  dom.stratigraphyChart.innerHTML = `<p class="empty-state">${escapeHtml(message)}</p>`;
  dom.nValueChart.innerHTML = `<p class="empty-state">${escapeHtml(message)}</p>`;
  setOutputButtons(false);
  showAppStatus("states.analysisStaleAnnouncement", {}, {
    code: "analysis-stale",
    tone: "info",
    preserveDraftIssue: true,
  });
}

function hasCurrentResult() {
  return Boolean(
    state.latestResult &&
      state.analysisRevision !== null &&
      state.analysisRevision === state.inputRevision
  );
}

function invalidateAnalysis({ showStale = true } = {}) {
  const wasStale = state.resultsAreStale;
  const hadVisibleAnalysis = state.resultsAreStale || state.hasRunAnalysis || hasCurrentResult();
  state.inputRevision += 1;
  state.latestResult = null;
  state.analysisRevision = null;
  state.hasRunAnalysis = false;
  state.resultsAreStale = hadVisibleAnalysis;
  setOutputButtons(false);
  if (showStale && state.resultsAreStale && !wasStale) {
    renderStaleState();
  }
}

function draftLimitParams() {
  return {
    maxRows: MAX_DRAFT_ROWS,
    maxLength: MAX_DRAFT_VALUE_LENGTH,
  };
}

function showAppStatus(
  key,
  params = {},
  { code = "general", tone = "info", preserveDraftIssue = false } = {}
) {
  if (preserveDraftIssue && state.appStatus?.code.startsWith("draft-")) {
    return;
  }
  if (
    state.appStatus?.key === key &&
    state.appStatus.code === code &&
    state.appStatus.tone === tone &&
    JSON.stringify(state.appStatus.params) === JSON.stringify(params)
  ) {
    return;
  }
  state.appStatus = { key, params, code, tone };
  refreshAppStatus();
}

function refreshAppStatus() {
  if (!state.appStatus) {
    dom.appStatus.textContent = "";
    delete dom.appStatus.dataset.tone;
    return;
  }
  dom.appStatus.dataset.tone = state.appStatus.tone;
  dom.appStatus.textContent = t(state.appStatus.key, state.appStatus.params);
}

function clearAppStatus() {
  state.appStatus = null;
  refreshAppStatus();
}

function setDraftReplacementAvailable(available) {
  dom.replaceDraftButton.hidden = !available;
}

function blockDraftRestore(statusKey = "states.draftRestoreBlocked") {
  state.draftRestoreBlocked = true;
  state.draftBlockStatusKey = statusKey;
  setDraftReplacementAvailable(true);
  showAppStatus(statusKey, {}, {
    code: "draft-restore-blocked",
    tone: "warning",
  });
}

function resolveDraftStatusAfterSuccessfulSave() {
  if (!state.appStatus?.code.startsWith("draft-")) {
    return;
  }
  if (state.resultsAreStale) {
    showAppStatus("states.analysisStaleAnnouncement", {}, {
      code: "analysis-stale",
      tone: "info",
    });
  } else {
    clearAppStatus();
  }
}

function initializeTables() {
  replaceLayerRows([
    { layer_id: "L1", soil_name: sampleSoil("sand"), thickness: 1.5, unit_weight: 18.0 },
    { layer_id: "L2", soil_name: sampleSoil("sand"), thickness: 2.0, unit_weight: 18.5 },
  ]);
  replaceNValueRows([
    { depth: 1.0, n: 5 },
    { depth: 2.5, n: 8 },
  ]);
}

function applyDefaultFieldValues() {
  setValue("projectName", "liquefaction_model_project");
  setValue("groundwaterLevel", "3.0");
  setValue("waterLevelBasis", "user_input");
  setValue("nThreshold", String(DEFAULT_N_THRESHOLD));
  setValue("calculationMethod", "PreliminaryScreeningOnly");
  setValue("seasonalConsideration", "unchecked");
}

function addLayerRow(values = {}, { invalidate = true, focus = false } = {}) {
  if (dom.layerTableBody.children.length >= MAX_DRAFT_ROWS) {
    showAppStatus("states.draftLimit", draftLimitParams(), {
      code: "draft-limit",
      tone: "warning",
    });
    return null;
  }
  const row = createInputRow(dom.layerRowTemplate, values);
  dom.layerTableBody.appendChild(row);
  localizeLayerRow(row, dom.layerTableBody.children.length);
  if (invalidate) {
    invalidateAnalysis();
    persistDraft();
  }
  if (focus) {
    row.querySelector("[data-field]")?.focus();
  }
  return row;
}

function addNValueRow(values = {}, { invalidate = true, focus = false } = {}) {
  if (dom.nValueTableBody.children.length >= MAX_DRAFT_ROWS) {
    showAppStatus("states.draftLimit", draftLimitParams(), {
      code: "draft-limit",
      tone: "warning",
    });
    return null;
  }
  const row = createInputRow(dom.nValueRowTemplate, values);
  dom.nValueTableBody.appendChild(row);
  localizeNValueRow(row, dom.nValueTableBody.children.length);
  if (invalidate) {
    invalidateAnalysis();
    persistDraft();
  }
  if (focus) {
    row.querySelector("[data-field]")?.focus();
  }
  return row;
}

function createInputRow(template, values) {
  const fragment = template.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
  return row;
}

function replaceLayerRows(rows) {
  return replaceInputRows(
    dom.layerTableBody,
    dom.layerRowTemplate,
    rows,
    localizeLayerRow
  );
}

function replaceNValueRows(rows) {
  return replaceInputRows(
    dom.nValueTableBody,
    dom.nValueRowTemplate,
    rows,
    localizeNValueRow
  );
}

function replaceInputRows(tbody, template, rows, localizeRow) {
  if (rows.length > MAX_DRAFT_ROWS) {
    showAppStatus("states.draftLimit", draftLimitParams(), {
      code: "draft-limit",
      tone: "warning",
    });
    return false;
  }
  const fragment = document.createDocumentFragment();
  rows.forEach((values, index) => {
    const row = createInputRow(template, values);
    localizeRow(row, index + 1);
    fragment.appendChild(row);
  });
  tbody.replaceChildren(fragment);
  return true;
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
  dom.layerTableBody
    .querySelectorAll("tr")
    .forEach((row, index) => localizeLayerRow(row, index + 1));
  dom.nValueTableBody
    .querySelectorAll("tr")
    .forEach((row, index) => localizeNValueRow(row, index + 1));
}

function localizeChangedRow(target) {
  const row = target.closest("tr");
  const tbody = row?.closest("tbody");
  if (!row || !tbody) {
    return;
  }
  const rowNumber = [...tbody.children].indexOf(row) + 1;
  if (tbody === dom.layerTableBody) {
    localizeLayerRow(row, rowNumber);
  } else if (tbody === dom.nValueTableBody) {
    localizeNValueRow(row, rowNumber);
  }
}

function localizeLayerRow(row, rowNumber) {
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
  const labels = {
    layer_id: t("table.layerId"),
    soil_name: t("table.soilName"),
    thickness: t("table.thickness"),
    unit_weight: t("table.unitWeight"),
    fc: t("table.fc"),
    ip: t("table.ip"),
    d50: t("table.d50"),
    d10: t("table.d10"),
    geological_age: t("table.geologicalAge"),
    note: t("table.note"),
  };
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (placeholders[key]) {
      input.setAttribute("placeholder", placeholders[key]);
    }
    input.setAttribute(
      "aria-label",
      t("accessibility.layerField", { field: labels[key] || key, row: rowNumber })
    );
  });
  const removeButton = row.querySelector("[data-remove-row]");
  const target = row.querySelector('[data-field="layer_id"]')?.value.trim() || String(rowNumber);
  removeButton.textContent = t("buttons.delete");
  removeButton.setAttribute(
    "aria-label",
    t("accessibility.removeLayer", { target, row: rowNumber })
  );
}

function localizeNValueRow(row, rowNumber) {
  const placeholders = {
    depth: t("placeholders.depth"),
    n: t("placeholders.nValue"),
    note: t("placeholders.rowNote"),
  };
  const labels = {
    depth: t("table.depth"),
    n: t("table.nValue"),
    special: t("table.specialValue"),
    note: t("table.note"),
  };
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (placeholders[key]) {
      input.setAttribute("placeholder", placeholders[key]);
    }
    input.setAttribute(
      "aria-label",
      t("accessibility.nValueField", { field: labels[key] || key, row: rowNumber })
    );
  });
  row.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  const removeButton = row.querySelector("[data-remove-row]");
  const target = row.querySelector('[data-field="depth"]')?.value.trim() || String(rowNumber);
  removeButton.textContent = t("buttons.delete");
  removeButton.setAttribute(
    "aria-label",
    t("accessibility.removeNValue", { target, row: rowNumber })
  );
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
  const row = trigger.closest("tr");
  if (!row) {
    return;
  }
  let focusTarget;
  if (tbody.children.length === 1) {
    row.querySelectorAll("[data-field]").forEach((input) => {
      input.value = "";
    });
    focusTarget = row.querySelector("[data-field]");
  } else {
    const adjacentRow = row.nextElementSibling || row.previousElementSibling;
    focusTarget =
      adjacentRow?.querySelector("[data-remove-row]") ||
      adjacentRow?.querySelector("[data-field]");
    row.remove();
  }
  localizeExistingRows();
  focusTarget?.focus();
  invalidateAnalysis();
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
      nThreshold: parseOptionalNumber(valueOf("nThreshold")) ?? DEFAULT_N_THRESHOLD,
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
  state.resultsAreStale = false;
  const data = collectFormData();
  const validation = validateInput(data);

  if (validation.errors.length > 0) {
    renderPrecheck(validation, null);
    renderWarnings(validation.errors, validation.warnings);
    dom.resultTableBody.innerHTML = `<tr><td colspan="17" class="empty-cell">${escapeHtml(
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
    state.analysisRevision = null;
    showAppStatus("states.analysisErrorAnnouncement", {}, {
      code: "analysis-error",
      tone: "warning",
      preserveDraftIssue: true,
    });
    dom.precheckSummary.focus();
    return;
  }

  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  const result = buildOutputs(normalized, modeled, validation.warnings);
  state.latestResult = result;
  state.analysisRevision = state.inputRevision;

  renderPrecheck(validation, result);
  renderWarnings(result.errors, result.warnings);
  renderResultTable(result.model.layers);
  renderStratigraphy(result.model.layers, result.meta.maxDepth, result.meta.groundwaterLevelUsed);
  renderNValueChart(normalized.nValues, result.meta.maxDepth, normalized.project.nThreshold);
  dom.aiResponse.textContent = result.aiResponse;
  dom.jsonOutput.textContent = result.jsonText;
  dom.reportOutput.textContent = result.reportText;
  setOutputButtons(true);
  showAppStatus("states.analysisCompleteAnnouncement", {}, {
    code: "analysis-complete",
    tone: "info",
    preserveDraftIssue: true,
  });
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
          <td>${formatModelDepth(layer.top_depth_m, 3)}</td>
          <td>${formatModelDepth(layer.bottom_depth_m, 3)}</td>
          <td>${formatModelDepth(layer.center_depth_m, 4)}</td>
          <td>${formatModelDepth(layer.thickness_m, 3)}</td>
          <td>${escapeHtml(layer.soil_name)}</td>
          <td>${escapeHtml(layer.soil_classification_label)}</td>
          <td>${escapeHtml(layer.saturation_label)}</td>
          <td>${formatMaybeNumber(layer.representative_n)}</td>
          <td>${formatMaybeNumber(layer.min_n)}</td>
          <td>${formatMaybeNumber(layer.total_overburden_kn_m2)}</td>
          <td>${formatMaybeNumber(layer.pore_pressure_kn_m2)}</td>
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
  const safeMaxDepth = Number.isFinite(maxDepth) && maxDepth > 0 ? maxDepth : 1;
  const scaleY = (depth) => margin.top + (depth / safeMaxDepth) * usableHeight;

  const depthGuides = buildAxisTicks(maxDepth)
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
  const specialLabels = [
    ...new Set(nValues.map((entry) => specialValueLabel(entry.special)).filter(Boolean)),
  ];
  const specialLegendText =
    specialLabels.length > 0
      ? `${t("table.specialValue")}: ${specialLabels.join(" / ")}`
      : "";
  const margin = { top: specialLabels.length > 0 ? 54 : 30, right: 26, bottom: 46, left: 76 };
  const usableHeight = height - margin.top - margin.bottom;
  const usableWidth = width - margin.left - margin.right;
  const safeThreshold = Number.isFinite(threshold) ? threshold : DEFAULT_N_THRESHOLD;
  const maxN = Math.max(
    30,
    ...nValues.map((entry) => (Number.isFinite(entry.n) ? entry.n : 0)),
    safeThreshold + 5
  );
  const safeMaxN = Number.isFinite(maxN) && maxN > 0 ? maxN : 1;
  const safeMaxDepth = Number.isFinite(maxDepth) && maxDepth > 0 ? maxDepth : 1;
  const scaleX = (value) => margin.left + (value / safeMaxN) * usableWidth;
  const scaleY = (depth) => margin.top + (depth / safeMaxDepth) * usableHeight;

  const depthGuides = buildAxisTicks(maxDepth)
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

  const xGuides = buildAxisTicks(maxN)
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
      const fill = entry.n > safeThreshold ? palette.candidateStroke : palette.water;
      const specialLabel = specialValueLabel(entry.special);
      const x = scaleX(entry.n);
      const y = scaleY(entry.depth);
      const pointLabel = `N=${entry.n}${specialLabel ? ` / ${specialLabel}` : ""}`;
      const marker = specialLabel
        ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${palette.threshold}" stroke="${palette.text}" stroke-width="1" transform="rotate(45 ${x} ${y})"></rect>`
        : `<circle cx="${x}" cy="${y}" r="5.5" fill="${fill}"></circle>`;
      return `
        <g>
          <title>${escapeHtml(pointLabel)}</title>
          ${marker}
          <text x="${x + 8}" y="${y - 8}" font-size="11" fill="${palette.text}">${escapeHtml(
            pointLabel
          )}</text>
        </g>
      `;
    })
    .join("");

  dom.nValueChart.innerHTML = `
    <svg class="nvalue-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(
      t("sections.nChart")
    )}">
      <desc>${escapeHtml(
        specialLegendText ? `${t("sections.nChart")}. ${specialLegendText}` : t("sections.nChart")
      )}</desc>
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="${palette.bg}"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="${palette.text}">${escapeHtml(t("sections.nChart"))}</text>
      ${
        specialLegendText
          ? `<text x="${margin.left}" y="38" font-size="10" fill="${palette.muted}">◇ ${escapeHtml(
              specialLegendText
            )}</text>`
          : ""
      }
      ${depthGuides}
      ${xGuides}
      <line x1="${scaleX(safeThreshold)}" y1="${margin.top}" x2="${scaleX(safeThreshold)}" y2="${height - margin.bottom}" stroke="${palette.threshold}" stroke-width="3" stroke-dasharray="6 4"></line>
      <text x="${scaleX(safeThreshold) + 8}" y="${margin.top + 16}" font-size="11" fill="${palette.threshold}">${escapeHtml(
        t("messages.thresholdLabel", { value: safeThreshold })
      )}</text>
      <polyline fill="none" stroke="${palette.water}" stroke-width="2.5" points="${points}"></polyline>
      ${circles}
      <text x="${width / 2}" y="${height - 8}" text-anchor="middle" font-size="12" fill="${palette.muted}">${escapeHtml(
        t("table.nValue")
      )}</text>
    </svg>
  `;
}

function specialValueLabel(value) {
  if (!value) {
    return "";
  }
  const key = N_VALUE_SPECIAL_I18N_KEYS[value];
  return key ? t(key) : String(value);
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
  if (state.draftRestoreBlocked) {
    showAppStatus(state.draftBlockStatusKey || "states.draftRestoreBlocked", {}, {
      code: "draft-restore-blocked",
      tone: "warning",
    });
    return false;
  }

  const draft = collectDraftSnapshot();
  if (!isValidDraft(draft)) {
    showAppStatus("states.draftLimit", draftLimitParams(), {
      code: "draft-limit",
      tone: "warning",
    });
    return false;
  }

  const saved = writeJsonStorage(storageProvider, DRAFT_KEY, draft);
  if (!saved) {
    showAppStatus("states.draftStatus", {}, {
      code: "draft-save-failed",
      tone: "warning",
    });
    return false;
  }
  resolveDraftStatusAfterSuccessfulSave();
  return true;
}

function replaceBlockedDraft() {
  if (!state.draftRestoreBlocked) {
    setDraftReplacementAvailable(false);
    return;
  }
  const draft = collectDraftSnapshot();
  const snapshotValid = isValidDraft(draft);
  const writeSucceeded = snapshotValid
    ? writeJsonStorage(storageProvider, DRAFT_KEY, draft)
    : false;
  const decision = decideDraftReplacement({
    blocked: state.draftRestoreBlocked,
    snapshotValid,
    writeSucceeded,
  });
  if (!snapshotValid) {
    showAppStatus("states.draftLimit", draftLimitParams(), {
      code: "draft-limit",
      tone: "warning",
    });
    return;
  }
  if (decision !== "replaced") {
    state.draftBlockStatusKey = "states.draftStatus";
    showAppStatus("states.draftStatus", {}, {
      code: "draft-save-failed",
      tone: "warning",
    });
    return;
  }
  state.draftRestoreBlocked = false;
  state.draftBlockStatusKey = null;
  showAppStatus("states.draftReplaced", {}, {
    code: "replacement-complete",
    tone: "info",
  });
  dom.appStatus.focus();
  setDraftReplacementAvailable(false);
}

function restoreDraft() {
  const readResult = readJsonStorageResult(storageProvider, DRAFT_KEY);
  const decision = decideDraftRestore({
    readStatus: readResult.status,
    snapshotValid: readResult.status === "ok" && isValidDraft(readResult.value),
  });
  if (decision === "missing") {
    return false;
  }
  if (decision === "unavailable") {
    blockDraftRestore("states.draftStatus");
    return false;
  }
  if (decision === "block") {
    blockDraftRestore();
    return false;
  }
  const draft = readResult.value;

  applyDefaultFieldValues();
  PLAIN_FIELD_IDS.forEach((key) => {
    if (Object.hasOwn(draft, key)) {
      setValue(key, draft[key]);
    }
  });

  const layerRows = draft.layers.length > 0 ? draft.layers : [{}];
  const nValueRows = draft.nValues.length > 0 ? draft.nValues : [{}];
  replaceLayerRows(layerRows);
  replaceNValueRows(nValueRows);
  state.draftRestoreBlocked = false;
  state.draftBlockStatusKey = null;
  setDraftReplacementAvailable(false);
  return true;
}

function isValidDraft(draft) {
  return isValidDraftStorage(draft, {
    plainFieldIds: PLAIN_FIELD_IDS,
    layerFieldKeys: LAYER_FIELD_KEYS,
    nValueFieldKeys: N_VALUE_FIELD_KEYS,
  });
}

function collectPlainFields() {
  return Object.fromEntries(PLAIN_FIELD_IDS.map((id) => [id, valueOf(id)]));
}

function collectDraftSnapshot() {
  return {
    ...collectPlainFields(),
    layers: rowsToObjects(dom.layerTableBody),
    nValues: rowsToObjects(dom.nValueTableBody),
  };
}

function clearAllInputs() {
  const draftRemoved = removeStorageItem(storageProvider, DRAFT_KEY);
  state.draftRestoreBlocked = !draftRemoved;
  state.draftBlockStatusKey = draftRemoved ? null : "states.draftStatus";
  setDraftReplacementAvailable(!draftRemoved);
  clearAppStatus();
  invalidateAnalysis({ showStale: false });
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
  state.resultsAreStale = false;
  renderIdleState();
  dom.precheckSummary.textContent = t("messages.clearDone");
  if (!draftRemoved) {
    showAppStatus("states.draftStatus", {}, {
      code: "draft-save-failed",
      tone: "warning",
    });
  }
}

function loadSampleData() {
  if (!state.draftRestoreBlocked) {
    setDraftReplacementAvailable(false);
    clearAppStatus();
  }
  const sample = getSampleData();
  Object.entries(sample).forEach(([key, value]) => {
    const element = document.querySelector(`#${key}`);
    if (element && typeof value !== "object") {
      element.value = value;
    }
  });
  replaceLayerRows(sample.layers);
  replaceNValueRows(sample.nValues);
  invalidateAnalysis();
  persistDraft();
}

function downloadJson() {
  if (!hasCurrentResult()) {
    return;
  }
  downloadFile(
    `${state.latestResult.project.project_name || "liquefaction-model"}.json`,
    `${state.latestResult.jsonText}\n`,
    "application/json"
  );
}

function downloadCsv() {
  if (!hasCurrentResult()) {
    return;
  }
  downloadFile(
    `${state.latestResult.project.project_name || "liquefaction-model"}.csv`,
    state.latestResult.csvText,
    "text/csv;charset=utf-8"
  );
}

async function copyPrompt() {
  if (!hasCurrentResult()) {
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
  const outputAvailable = enabled && hasCurrentResult();
  dom.downloadJsonButton.disabled = !outputAvailable;
  dom.downloadCsvButton.disabled = !outputAvailable;
  dom.copyPromptButton.disabled = !outputAvailable;
  dom.printButton.disabled = !outputAvailable;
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
