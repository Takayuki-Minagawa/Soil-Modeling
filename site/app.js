const STORAGE_KEY = "liquefaction-model-studio-v1";
const WATER_UNIT_WEIGHT = 9.81;
const DEFAULT_N_THRESHOLD = 20;

const SOIL_RULES = [
  { pattern: /細砂|fine sand/i, normalized: "fine_sand", label: "細砂", candidate: true },
  { pattern: /中砂|medium sand/i, normalized: "medium_sand", label: "中砂", candidate: true },
  { pattern: /シルト質砂|silty sand/i, normalized: "silty_sand", label: "シルト質砂", candidate: true },
  { pattern: /砂質シルト|sandy silt/i, normalized: "sandy_silt", label: "砂質シルト", candidate: false, review: true },
  { pattern: /砂礫|gravelly sand|gravel/i, normalized: "gravelly_sand", label: "砂礫", candidate: true },
  { pattern: /砂|sand/i, normalized: "sand", label: "砂", candidate: true },
  { pattern: /シルト|silt/i, normalized: "silt", label: "シルト", candidate: false, review: true },
  { pattern: /粘土|clay/i, normalized: "clay", label: "粘土", candidate: false, review: true },
  { pattern: /埋土|fill/i, normalized: "fill", label: "埋土", candidate: true, review: true },
  { pattern: /盛土|embankment/i, normalized: "embankment_fill", label: "盛土", candidate: true, review: true },
  { pattern: /有機質土|organic/i, normalized: "organic_soil", label: "有機質土", candidate: false, review: true },
  { pattern: /腐植土|humic/i, normalized: "humic_soil", label: "腐植土", candidate: false, review: true },
];

const SOIL_COLORS = {
  fine_sand: "#efb966",
  medium_sand: "#dda15e",
  silty_sand: "#cf9d6b",
  sandy_silt: "#c5ac8b",
  gravelly_sand: "#b67843",
  sand: "#df9f56",
  silt: "#a6997f",
  clay: "#8b7d6b",
  fill: "#d48e73",
  embankment_fill: "#c87b5b",
  organic_soil: "#6f6b56",
  humic_soil: "#5b5949",
  unknown: "#bcb0a3",
};

const SAMPLE_DATA = {
  projectName: "liquefaction_model_project",
  siteName: "臨海埋立地サンプル",
  boreholeId: "BH-1",
  groundElevation: "",
  projectNote: "液状化判定候補層抽出までを確認するサンプル",
  groundwaterLevel: 3,
  waterLevelBasis: "既往ボーリング記録",
  observationDate: "",
  seasonalConsideration: "未確認",
  calculationMethod: "PreliminaryScreeningOnly",
  nThreshold: 20,
  designHorizontalCoefficient: "",
  maxAcceleration: "",
  magnitude: "",
  regionalFactor: "",
  groundType: "",
  assumptionNote: "",
  layers: [
    { layer_id: "L1", soil_name: "埋土", thickness: 1.5, unit_weight: 18.0, fc: "", ip: "", d50: "", d10: "", geological_age: "人工", note: "表層造成土" },
    { layer_id: "L2", soil_name: "砂", thickness: 4.0, unit_weight: 18.5, fc: "", ip: "", d50: "", d10: "", geological_age: "沖積", note: "水位で分割見込み" },
    { layer_id: "L3", soil_name: "粘土", thickness: 4.5, unit_weight: 17.0, fc: "", ip: "", d50: "", d10: "", geological_age: "沖積", note: "塑性確認" },
  ],
  nValues: [
    { depth: 1.0, n: 5, special: "", note: "" },
    { depth: 2.0, n: 8, special: "", note: "" },
    { depth: 4.0, n: 8, special: "", note: "" },
    { depth: 7.0, n: 3, special: "", note: "" },
  ],
};

const dom = {};
const state = {
  latestResult: null,
};

document.addEventListener("DOMContentLoaded", () => {
  bindDom();
  attachEvents();
  initializeTables();
  restoreDraft();
});

function bindDom() {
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
}

function attachEvents() {
  dom.addLayerButton.addEventListener("click", () => addLayerRow());
  dom.addNValueButton.addEventListener("click", () => addNValueRow());
  dom.loadSampleButton.addEventListener("click", () => loadSampleData());
  dom.clearButton.addEventListener("click", clearAllInputs);
  dom.analyzeButton.addEventListener("click", runAnalysis);
  dom.downloadJsonButton.addEventListener("click", () => {
    if (state.latestResult) {
      downloadFile(
        `${state.latestResult.project.project_name || "liquefaction-model"}.json`,
        `${state.latestResult.jsonText}\n`,
        "application/json"
      );
    }
  });
  dom.downloadCsvButton.addEventListener("click", () => {
    if (state.latestResult) {
      downloadFile(
        `${state.latestResult.project.project_name || "liquefaction-model"}.csv`,
        state.latestResult.csvText,
        "text/csv;charset=utf-8"
      );
    }
  });
  dom.copyPromptButton.addEventListener("click", async () => {
    if (!state.latestResult) {
      return;
    }
    await navigator.clipboard.writeText(state.latestResult.aiPrompt);
    dom.copyPromptButton.textContent = "コピー済み";
    window.setTimeout(() => {
      dom.copyPromptButton.textContent = "AIプロンプトをコピー";
    }, 1600);
  });
  dom.printButton.addEventListener("click", () => window.print());
  document.body.addEventListener("click", handleRowRemoval);
  document.body.addEventListener("input", debounce(() => persistDraft(), 120));
  document.body.addEventListener("change", debounce(() => persistDraft(), 120));
}

function initializeTables() {
  addLayerRow({ layer_id: "L1", soil_name: "砂", thickness: 1.5, unit_weight: 18.0 });
  addLayerRow({ layer_id: "L2", soil_name: "砂", thickness: 2.0, unit_weight: 18.5 });
  addNValueRow({ depth: 1.0, n: 5 });
  addNValueRow({ depth: 2.5, n: 8 });
}

function addLayerRow(values = {}) {
  const fragment = dom.layerRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
  dom.layerTableBody.appendChild(row);
}

function addNValueRow(values = {}) {
  const fragment = dom.nValueRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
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
  const project = {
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
  };

  const layers = rowsToObjects(dom.layerTableBody);
  const nValues = rowsToObjects(dom.nValueTableBody);

  return { project, layers, nValues };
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
  const data = collectFormData();
  const validation = validateInput(data);

  if (validation.errors.length > 0) {
    renderPrecheck(validation, null);
    renderWarnings(validation.errors, validation.warnings);
    dom.resultTableBody.innerHTML =
      '<tr><td colspan="15" class="empty-cell">入力エラーを修正するとモデルを作成できます。</td></tr>';
    dom.aiResponse.textContent = "入力エラーがあります。表の必須項目と数値条件を修正してください。";
    dom.jsonOutput.textContent = JSON.stringify({ errors: validation.errors }, null, 2);
    dom.reportOutput.textContent = "入力エラーがあるためレポートは生成できません。";
    dom.stratigraphyChart.innerHTML = '<p class="empty-state">入力エラーが解消されると柱状図を表示します。</p>';
    dom.nValueChart.innerHTML = '<p class="empty-state">入力エラーが解消されるとN値分布を表示します。</p>';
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

function validateInput(data) {
  const errors = [];
  const warnings = [];

  if (!Number.isFinite(data.project.groundwaterLevel)) {
    errors.push("地下水位は数値で入力してください。");
  }

  if (data.layers.length === 0) {
    errors.push("少なくとも1層以上の地層入力が必要です。");
  }
  if (data.nValues.length === 0) {
    errors.push("少なくとも1件以上のN値入力が必要です。");
  }

  data.layers.forEach((layer, index) => {
    const rowLabel = `${index + 1}行目`;
    const thickness = parseOptionalNumber(layer.thickness);
    const unitWeight = parseOptionalNumber(layer.unit_weight);

    if (!layer.layer_id) {
      errors.push(`地層入力 ${rowLabel}: 層番号は必須です。`);
    }
    if (!layer.soil_name) {
      errors.push(`地層入力 ${rowLabel}: 土質は必須です。`);
    }
    if (!Number.isFinite(thickness) || thickness <= 0) {
      errors.push(`地層入力 ${rowLabel}: 層厚は0より大きい値を入力してください。`);
    }
    if (!Number.isFinite(unitWeight)) {
      errors.push(`地層入力 ${rowLabel}: 単位体積重量は必須です。`);
    } else if (unitWeight < 5 || unitWeight > 30) {
      warnings.push(`地層入力 ${rowLabel}: 単位体積重量 ${unitWeight} kN/m³ は確認が必要です。`);
    }
    if (layer.soil_name.includes("砂") && layer.soil_name.includes("粘")) {
      warnings.push(`地層入力 ${rowLabel}: 土質名 "${layer.soil_name}" は砂質土と粘性土の混在表記です。`);
    }
  });

  data.nValues.forEach((entry, index) => {
    const rowLabel = `${index + 1}行目`;
    const depth = parseOptionalNumber(entry.depth);
    const n = parseOptionalNumber(entry.n);
    if (!Number.isFinite(depth) || depth < 0) {
      errors.push(`N値入力 ${rowLabel}: 深度は0以上の数値を入力してください。`);
    }
    if (!Number.isFinite(n)) {
      errors.push(`N値入力 ${rowLabel}: N値は必須です。`);
    } else if (n < 0) {
      errors.push(`N値入力 ${rowLabel}: N値に負値は使用できません。`);
    } else if (n > 50) {
      warnings.push(`N値入力 ${rowLabel}: N値 ${n} は50超のため換算値や特殊値の確認が必要です。`);
    }
  });

  const totalThickness = data.layers.reduce((sum, layer) => sum + (parseOptionalNumber(layer.thickness) || 0), 0);
  const maxNDepth = data.nValues.reduce((max, entry) => Math.max(max, parseOptionalNumber(entry.depth) || 0), 0);

  if (Number.isFinite(data.project.groundwaterLevel) && data.project.groundwaterLevel < 0) {
    warnings.push("地下水位が0未満です。自噴または地表面上水位の扱いを技術者確認してください。");
  }
  if (Number.isFinite(data.project.groundwaterLevel) && data.project.groundwaterLevel > totalThickness) {
    warnings.push("地下水位が最深度より深いため、全層を不飽和扱いにする前に入力条件を確認してください。");
  }
  if (maxNDepth > totalThickness) {
    warnings.push("層厚合計がN値最大深度より浅く、深部地層データが不足しています。");
  }
  if (!data.project.designHorizontalCoefficient && !data.project.maxAcceleration && !data.project.magnitude) {
    warnings.push("地震動条件が未入力のため、正式なFL判定は実行できません。");
  }

  return { errors, warnings, totalThickness, maxNDepth };
}

function normalizeData(data) {
  const project = { ...data.project };
  const layers = data.layers.map((layer, index) => {
    const soil = normalizeSoil(layer.soil_name);
    return {
      layer_id: layer.layer_id || `L${index + 1}`,
      soil_name: layer.soil_name,
      normalized_soil: soil.normalized,
      soil_label: soil.label,
      is_candidate_soil: soil.candidate,
      needs_soil_review: soil.review,
      thickness: parseOptionalNumber(layer.thickness),
      unit_weight: parseOptionalNumber(layer.unit_weight),
      fc: parseOptionalNumber(layer.fc),
      ip: parseOptionalNumber(layer.ip),
      d50: parseOptionalNumber(layer.d50),
      d10: parseOptionalNumber(layer.d10),
      geological_age: layer.geological_age,
      note: layer.note,
    };
  });

  const nValues = data.nValues
    .map((entry) => ({
      depth: parseOptionalNumber(entry.depth),
      n: parseOptionalNumber(entry.n),
      special: entry.special,
      note: entry.note,
    }))
    .sort((a, b) => a.depth - b.depth);

  return { project, layers, nValues };
}

function normalizeSoil(soilName) {
  const match = SOIL_RULES.find((rule) => rule.pattern.test(soilName));
  if (match) {
    return match;
  }
  return { normalized: "unknown", label: soilName || "未分類", candidate: false, review: true };
}

function buildModel(data) {
  const baseLayers = [];
  let currentDepth = 0;

  data.layers.forEach((layer) => {
    const top = currentDepth;
    const bottom = currentDepth + layer.thickness;
    baseLayers.push({
      ...layer,
      top_depth_m: round(top),
      bottom_depth_m: round(bottom),
      center_depth_m: round((top + bottom) / 2),
      parent_layer_id: layer.layer_id,
      is_split: false,
    });
    currentDepth = bottom;
  });

  const splitLayers = splitLayersByGroundwater(baseLayers, data.project.groundwaterLevel);
  const layersWithNValues = assignNValues(splitLayers, data.nValues);
  const layersWithStress = calculateStress(layersWithNValues, data.project.groundwaterLevel);
  const screenedLayers = screenLayers(layersWithStress, data.project);

  return {
    layers: screenedLayers,
    maxDepth: round(currentDepth),
  };
}

function splitLayersByGroundwater(layers, groundwaterLevel) {
  if (!Number.isFinite(groundwaterLevel) || groundwaterLevel <= 0) {
    return layers.map((layer) => ({
      ...layer,
      saturation: "saturated",
      saturation_label: "飽和",
      layer_id: layer.layer_id,
    }));
  }

  return layers.flatMap((layer) => {
    if (groundwaterLevel <= layer.top_depth_m || groundwaterLevel >= layer.bottom_depth_m) {
      const saturated = groundwaterLevel <= layer.top_depth_m;
      return [
        {
          ...layer,
          saturation: saturated ? "saturated" : "unsaturated",
          saturation_label: saturated ? "飽和" : "不飽和",
        },
      ];
    }

    const upperThickness = round(groundwaterLevel - layer.top_depth_m);
    const lowerThickness = round(layer.bottom_depth_m - groundwaterLevel);
    const common = {
      ...layer,
      is_split: true,
    };

    return [
      {
        ...common,
        layer_id: `${layer.layer_id}a`,
        top_depth_m: layer.top_depth_m,
        bottom_depth_m: round(groundwaterLevel),
        center_depth_m: round((layer.top_depth_m + groundwaterLevel) / 2),
        thickness: upperThickness,
        saturation: "unsaturated",
        saturation_label: "不飽和",
      },
      {
        ...common,
        layer_id: `${layer.layer_id}b`,
        top_depth_m: round(groundwaterLevel),
        bottom_depth_m: layer.bottom_depth_m,
        center_depth_m: round((groundwaterLevel + layer.bottom_depth_m) / 2),
        thickness: lowerThickness,
        saturation: "saturated",
        saturation_label: "飽和",
      },
    ];
  });
}

function assignNValues(layers, nValues) {
  return layers.map((layer) => {
    const assigned = [];
    const notes = [];

    nValues.forEach((entry) => {
      const onUpperBoundary = nearlyEqual(entry.depth, layer.top_depth_m) && layer.top_depth_m !== 0;
      const inLayer = entry.depth > layer.top_depth_m && entry.depth < layer.bottom_depth_m;
      const onLowerBoundary = nearlyEqual(entry.depth, layer.bottom_depth_m);

      if (inLayer || onUpperBoundary || onLowerBoundary) {
        assigned.push(entry);
        if (onUpperBoundary || onLowerBoundary || entry.special === "boundary_value") {
          notes.push(`N値深度 ${entry.depth}m は層境界に位置するため帰属確認が必要です。`);
        }
      }
    });

    const nValuesOnly = assigned.map((entry) => entry.n).filter(Number.isFinite);
    const avgN = nValuesOnly.length > 0 ? round(average(nValuesOnly), 2) : null;
    const minN = nValuesOnly.length > 0 ? Math.min(...nValuesOnly) : null;
    const representativeN = minN ?? avgN;

    if (nValuesOnly.length === 0) {
      notes.push("N値不足");
    }

    return {
      ...layer,
      n_values: assigned,
      n_statistics: {
        count: assigned.length,
        average: avgN,
        minimum: minN,
        representative: representativeN,
      },
      notes,
    };
  });
}

function calculateStress(layers, groundwaterLevel) {
  let cumulativeStressAtTop = 0;

  return layers.map((layer) => {
    const thickness = layer.bottom_depth_m - layer.top_depth_m;
    const stressAtCenter = cumulativeStressAtTop + layer.unit_weight * (thickness / 2);
    const waterDepth = Math.max(0, layer.center_depth_m - groundwaterLevel);
    const porePressure = layer.saturation === "saturated" ? WATER_UNIT_WEIGHT * waterDepth : 0;
    const effectiveStress = stressAtCenter - porePressure;
    const totalAtBottom = cumulativeStressAtTop + layer.unit_weight * thickness;

    cumulativeStressAtTop = totalAtBottom;

    return {
      ...layer,
      total_overburden_kn_m2: round(stressAtCenter, 2),
      effective_overburden_kn_m2: round(Math.max(effectiveStress, 0), 2),
      pore_pressure_kn_m2: round(porePressure, 2),
    };
  });
}

function screenLayers(layers, project) {
  const earthquakeReady = isEarthquakeCaseReady(project);

  return layers.map((layer) => {
    const missingItems = [];
    if (!Number.isFinite(layer.fc)) {
      missingItems.push("fc");
    }
    if (!Number.isFinite(layer.ip)) {
      missingItems.push("ip");
    }
    if (!Number.isFinite(layer.d50)) {
      missingItems.push("d50");
    }
    if (!Number.isFinite(layer.d10)) {
      missingItems.push("d10");
    }
    if (!earthquakeReady) {
      missingItems.push("earthquake_case");
    }
    if (!Number.isFinite(layer.n_statistics.representative)) {
      missingItems.push("n_values");
    }

    const withinDepth = layer.top_depth_m < 20;
    const saturated = layer.saturation === "saturated";
    const nQualified =
      Number.isFinite(layer.n_statistics.representative) &&
      layer.n_statistics.representative <= project.nThreshold;
    const provisionalNQualified = !Number.isFinite(layer.n_statistics.representative);
    const isCandidate = withinDepth && saturated && layer.is_candidate_soil && (nQualified || provisionalNQualified);
    const needsEngineerReview =
      layer.needs_soil_review ||
      layer.notes.length > 0 ||
      (layer.normalized_soil === "clay" && !Number.isFinite(layer.ip)) ||
      layer.normalized_soil === "unknown";

    let status = "対象外候補";
    if (needsEngineerReview) {
      status = "要技術者確認";
    }
    if (isCandidate) {
      status = missingItems.filter((item) => item !== "n_values").length > 0 ? "判定保留" : "判定可能";
    } else if (withinDepth && saturated && !layer.is_candidate_soil) {
      status = "対象外候補";
    }

    if (isCandidate && missingItems.length > 0) {
      status = "候補層";
    }

    return {
      ...layer,
      liquefaction_screening: {
        is_candidate: isCandidate,
        status,
        missing_items: missingItems,
        reasons: buildLayerReasons(layer, isCandidate, withinDepth, saturated, nQualified),
      },
      needs_engineer_review: needsEngineerReview,
    };
  });
}

function buildLayerReasons(layer, isCandidate, withinDepth, saturated, nQualified) {
  const reasons = [];
  if (isCandidate) {
    reasons.push("地下水位以深または飽和条件にある。");
    reasons.push("土質名が砂質土または埋土系として液状化候補に該当する。");
    reasons.push("GL-20m以内に位置する。");
    if (nQualified) {
      reasons.push("代表N値が設定閾値以下である。");
    } else if (!Number.isFinite(layer.n_statistics.representative)) {
      reasons.push("N値不足のため安全側に候補層として扱う。");
    }
  } else {
    if (!withinDepth) {
      reasons.push("GL-20m以深である。");
    }
    if (!saturated) {
      reasons.push("地下水位以浅である。");
    }
    if (!layer.is_candidate_soil) {
      reasons.push("土質分類が候補土に該当しない。");
    }
    if (Number.isFinite(layer.n_statistics.representative) && !nQualified) {
      reasons.push("代表N値が設定閾値を超える。");
    }
  }
  return reasons;
}

function buildOutputs(data, modeled, validationWarnings) {
  const resultWarnings = [...validationWarnings];
  const layers = modeled.layers.map((layer) => {
    const perLayerWarnings = [];
    if (layer.is_split) {
      perLayerWarnings.push("地下水位で分割したサブレイヤーです。");
    }
    if (layer.needs_engineer_review) {
      perLayerWarnings.push("技術者確認が必要です。");
    }
    return {
      layer_id: layer.layer_id,
      parent_layer_id: layer.parent_layer_id,
      top_depth_m: layer.top_depth_m,
      bottom_depth_m: layer.bottom_depth_m,
      center_depth_m: layer.center_depth_m,
      thickness_m: layer.thickness,
      soil_name: layer.soil_name,
      soil_classification: layer.normalized_soil,
      unit_weight_kn_m3: layer.unit_weight,
      fc: layer.fc,
      ip: layer.ip,
      d50: layer.d50,
      d10: layer.d10,
      n_values: layer.n_values.map((entry) => ({
        depth_m: entry.depth,
        n: entry.n,
        special: entry.special,
        note: entry.note,
      })),
      representative_n: layer.n_statistics.representative,
      average_n: layer.n_statistics.average,
      min_n: layer.n_statistics.minimum,
      saturation: layer.saturation,
      total_overburden_kn_m2: layer.total_overburden_kn_m2,
      effective_overburden_kn_m2: layer.effective_overburden_kn_m2,
      liquefaction_screening_status: layer.liquefaction_screening.status,
      candidate: layer.liquefaction_screening.is_candidate,
      missing_items: layer.liquefaction_screening.missing_items,
      reasons: layer.liquefaction_screening.reasons,
      notes: [...layer.notes, ...perLayerWarnings],
    };
  });

  const missingGlobal = collectGlobalMissingItems(layers, data.project);
  if (missingGlobal.length > 0) {
    resultWarnings.push(`正式なFL判定には ${missingGlobal.join(", ")} が不足しています。`);
  }
  if (!isEarthquakeCaseReady(data.project)) {
    resultWarnings.push("地震動条件が不足しているため、FL/PL/H1/Dcyの正式計算は実行していません。");
  }
  resultWarnings.push("この結果は入力データに基づく液状化解析用モデルの自動整理結果です。最終判断は地盤技術者または設計者が行ってください。");

  const projectBlock = {
    project_name: data.project.projectName,
    site_name: data.project.siteName,
    borehole_id: data.project.boreholeId,
    groundwater_level_m: data.project.groundwaterLevel,
    groundwater_basis: data.project.waterLevelBasis || "user_input",
    observation_date: data.project.observationDate || null,
    seasonal_consideration: data.project.seasonalConsideration,
    calculation_method: data.project.calculationMethod,
    n_threshold: data.project.nThreshold,
    ground_surface_elevation_m: data.project.groundElevation,
    designHorizontalCoefficient: data.project.designHorizontalCoefficient,
    maxAcceleration: data.project.maxAcceleration,
    magnitude: data.project.magnitude,
    regionalFactor: data.project.regionalFactor,
    groundType: data.project.groundType,
    unit_system: "kN-m",
  };

  const jsonObject = {
    project: projectBlock,
    model: {
      type: "1D_geotechnical_liquefaction_model",
      max_depth_m: modeled.maxDepth,
      layers,
    },
    warnings: unique(resultWarnings),
    assumptions: data.project.assumptionNote
      ? [
          {
            type: "user_supplied_assumption",
            note: data.project.assumptionNote,
            disclaimer: "設計用の確定値ではありません。技術者確認なしに最終判定へ使用しないでください。",
          },
        ]
      : [],
  };

  const jsonText = JSON.stringify(jsonObject, null, 2);
  const csvText = toCsv(layers);
  const aiResponse = buildAiResponse(projectBlock, layers, missingGlobal, data.project.assumptionNote);
  const reportText = buildReportText(projectBlock, modeled.maxDepth, layers, missingGlobal, unique(resultWarnings));
  const aiPrompt = buildAiPrompt(projectBlock, layers, missingGlobal, data.project.assumptionNote);

  return {
    project: projectBlock,
    model: jsonObject.model,
    warnings: unique(resultWarnings),
    errors: [],
    jsonText,
    csvText,
    aiResponse,
    reportText,
    aiPrompt,
    meta: {
      maxDepth: modeled.maxDepth,
    },
  };
}

function collectGlobalMissingItems(layers, project) {
  const missing = new Set();
  layers.forEach((layer) => {
    layer.missing_items.forEach((item) => {
      if (item !== "n_values") {
        missing.add(item);
      }
    });
  });
  if (!isEarthquakeCaseReady(project)) {
    missing.add("earthquake_case");
  }
  return [...missing];
}

function buildAiResponse(project, layers, missingItems, assumptionNote) {
  const candidates = layers.filter((layer) => layer.candidate);
  const candidateText =
    candidates.length > 0
      ? candidates.map((layer) => `${layer.layer_id}(${layer.soil_name}, ${layer.top_depth_m}-${layer.bottom_depth_m}m)`).join("、")
      : "該当なし";

  const assumptionSection = assumptionNote
    ? `\n以下は仮定値であり、設計用の確定値ではありません。\n${assumptionNote}\n技術者確認なしに最終判定へ使用しないでください。\n`
    : "";

  return [
    "入力データを確認しました。",
    "以下のモデル作成が可能です。",
    "1. 地層構成モデル",
    "2. 地下水位による飽和・不飽和区分",
    "3. N値の層別整理",
    "4. 液状化判定候補層の抽出",
    "",
    `暫定的に抽出された候補層: ${candidateText}`,
    "",
    missingItems.length > 0
      ? `ただし、正式なFL判定には以下が不足しています。\n- ${missingItems.join("\n- ")}`
      : "正式なFL判定に必要な主入力は揃っていますが、初期版では正式FL計算モジュールは未実装です。",
    "",
    "正式な液状化判定を行うには、細粒分含有率FC、塑性指数IP、D50、D10、地震動条件が必要です。",
    "これらを入力しますか。",
    "または、今回は「液状化判定候補層の抽出」までにしますか。",
    assumptionSection,
    "注意：",
    "この結果は入力データに基づく液状化解析用モデルの自動整理結果です。",
    "正式な設計・判定には、採用基準、土質試験結果、地下水位設定、地震動条件、技術者確認が必要です。",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildReportText(project, maxDepth, layers, missingItems, warnings) {
  const candidateRows = layers.filter((layer) => layer.candidate);

  return [
    "液状化解析用地盤モデル作成結果",
    "",
    "1. 入力条件",
    `- 地下水位: GL-${project.groundwater_level_m}m`,
    `- 最大解析深度: GL-${maxDepth}m`,
    `- ボーリング孔番号: ${project.borehole_id || "未入力"}`,
    `- 採用基準: ${project.calculation_method}`,
    `- 地震動条件: ${isEarthquakeCaseReady(project) ? "入力あり" : "不足"}`,
    "",
    "2. 地層構成",
    ...layers.map(
      (layer) =>
        `- ${layer.layer_id}: ${layer.top_depth_m}m〜${layer.bottom_depth_m}m / ${layer.soil_name} / ${layer.saturation === "saturated" ? "飽和" : "不飽和"} / 代表N=${formatMaybeNumber(layer.representative_n)}`
    ),
    "",
    "3. N値分布",
    ...layers.map(
      (layer) =>
        `- ${layer.layer_id}: 平均N=${formatMaybeNumber(layer.average_n)}, 最小N=${formatMaybeNumber(layer.min_n)}, 採用代表N=${formatMaybeNumber(layer.representative_n)}`
    ),
    "",
    "4. 地下水位による飽和区分",
    `地下水位はGL-${project.groundwater_level_m}mであり、GL-${project.groundwater_level_m}m以深を飽和層として扱った。`,
    "地下水位が層内に位置する層については、解析上、層を分割した。",
    "",
    "5. 液状化判定候補層",
    ...(candidateRows.length > 0
      ? candidateRows.map((layer) => `- ${layer.layer_id}: ${layer.soil_name} / ${layer.top_depth_m}m〜${layer.bottom_depth_m}m / ${layer.liquefaction_screening_status}`)
      : ["- 候補層は抽出されませんでした。"]),
    "",
    "6. 不足データ",
    ...(missingItems.length > 0 ? missingItems.map((item) => `- ${item}`) : ["- 主入力不足なし。ただし正式FL計算モジュールは未実装。"]),
    "",
    "7. 注意事項",
    ...warnings.map((warning) => `- ${warning}`),
  ].join("\n");
}

function buildAiPrompt(project, layers, missingItems, assumptionNote) {
  const layerSummary = layers
    .map(
      (layer) =>
        `${layer.layer_id}: ${layer.top_depth_m}-${layer.bottom_depth_m}m, 土質=${layer.soil_name}, 区分=${layer.soil_classification}, 水位区分=${layer.saturation}, 代表N=${formatMaybeNumber(layer.representative_n)}`
    )
    .join("\n");

  return [
    "あなたは地盤工学・液状化解析モデル作成を支援するAIです。",
    `プロジェクト名: ${project.project_name || "未設定"}`,
    `地下水位: GL-${project.groundwater_level_m}m`,
    `採用基準: ${project.calculation_method}`,
    "以下の層構成モデルを前提に、液状化解析用モデルの説明と不足データ整理を行ってください。",
    layerSummary,
    missingItems.length > 0 ? `不足項目: ${missingItems.join(", ")}` : "不足項目: 主要入力は揃っています。",
    assumptionNote ? `仮定: ${assumptionNote}` : "仮定: なし",
    "安全・非液状化を断定せず、技術者確認事項を明示してください。",
  ].join("\n");
}

function renderPrecheck(validation, result) {
  if (!result) {
    dom.precheckSummary.textContent = [
      "入力データを確認しました。",
      "入力エラーがあるため、以下を修正してください。",
      ...validation.errors.map((error) => `- ${error}`),
    ].join("\n");
    return;
  }

  const candidateCount = result.model.layers.filter((layer) => layer.candidate).length;
  const missingItems = collectGlobalMissingItems(result.model.layers, result.project);

  dom.precheckSummary.textContent = [
    "入力データを確認しました。",
    "以下のモデル作成が可能です。",
    "1. 地層構成モデル",
    "2. 地下水位による飽和・不飽和区分",
    "3. N値の層別整理",
    "4. 液状化判定候補層の抽出",
    `5. JSON / CSV 出力`,
    "",
    `抽出候補層数: ${candidateCount} 層`,
    missingItems.length > 0 ? `正式なFL判定の不足項目: ${missingItems.join(", ")}` : "主な入力不足は解消済みです。",
  ].join("\n");
}

function renderWarnings(errors, warnings) {
  const items = [];
  errors.forEach((message) => items.push({ kind: "warning", message }));
  warnings.forEach((message) => items.push({ kind: "info", message }));

  if (items.length === 0) {
    dom.warningList.innerHTML = '<div class="info-item">エラーや追加警告はありません。</div>';
    return;
  }

  dom.warningList.innerHTML = items
    .map(
      (item) =>
        `<div class="${item.kind === "warning" ? "warning-item" : "info-item"}">${escapeHtml(item.message)}</div>`
    )
    .join("");
}

function renderResultTable(layers) {
  dom.resultTableBody.innerHTML = layers
    .map((layer) => {
      const candidateChip = layer.candidate
        ? '<span class="status-chip candidate">候補</span>'
        : '<span class="status-chip outside">候補外</span>';
      const statusClass =
        layer.liquefaction_screening_status === "判定可能"
          ? "ready"
          : layer.liquefaction_screening_status === "対象外候補"
            ? "outside"
            : layer.liquefaction_screening_status === "候補層"
              ? "candidate"
              : "hold";

      return `
        <tr>
          <td>${escapeHtml(layer.layer_id)}</td>
          <td>${layer.top_depth_m.toFixed(2)}</td>
          <td>${layer.bottom_depth_m.toFixed(2)}</td>
          <td>${layer.thickness_m.toFixed(2)}</td>
          <td>${escapeHtml(layer.soil_name)}</td>
          <td>${escapeHtml(layer.soil_classification)}</td>
          <td>${layer.saturation === "saturated" ? "飽和" : "不飽和"}</td>
          <td>${formatMaybeNumber(layer.representative_n)}</td>
          <td>${formatMaybeNumber(layer.min_n)}</td>
          <td>${formatMaybeNumber(layer.total_overburden_kn_m2)}</td>
          <td>${formatMaybeNumber(layer.effective_overburden_kn_m2)}</td>
          <td>${candidateChip}</td>
          <td><span class="status-chip ${statusClass}">${escapeHtml(layer.liquefaction_screening_status)}</span></td>
          <td>${escapeHtml(layer.missing_items.join(", ") || "-")}</td>
          <td>${escapeHtml(layer.notes.join(" / ") || "-")}</td>
        </tr>
      `;
    })
    .join("");
}

function renderStratigraphy(layers, maxDepth, groundwaterLevel) {
  const width = 540;
  const height = 560;
  const margin = { top: 30, right: 110, bottom: 26, left: 86 };
  const columnWidth = 116;
  const usableHeight = height - margin.top - margin.bottom;
  const scaleY = (depth) => margin.top + (depth / maxDepth) * usableHeight;

  const blocks = layers
    .map((layer) => {
      const y = scaleY(layer.top_depth_m);
      const rectHeight = Math.max(10, scaleY(layer.bottom_depth_m) - y);
      const fill = SOIL_COLORS[layer.soil_classification] || SOIL_COLORS.unknown;
      const stroke = layer.candidate ? "#7a3b00" : "#594431";
      const dash = layer.candidate ? "" : 'stroke-dasharray="4 3"';
      const label = `${layer.layer_id} ${layer.soil_name} ${layer.saturation === "saturated" ? "飽和" : "不飽和"}`;
      return `
        <g>
          <rect x="${margin.left}" y="${y}" width="${columnWidth}" height="${rectHeight}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5" ${dash}></rect>
          <text x="${margin.left + columnWidth + 18}" y="${y + rectHeight / 2}" dominant-baseline="middle" font-size="12" fill="#2d2319">${escapeHtml(label)}</text>
          <text x="${margin.left - 16}" y="${y + 4}" text-anchor="end" font-size="12" fill="#645544">${layer.top_depth_m.toFixed(1)}m</text>
        </g>
      `;
    })
    .join("");

  const depthGuides = Array.from({ length: Math.floor(maxDepth) + 1 }, (_, value) => value)
    .map((value) => {
      const y = scaleY(value);
      return `
        <g>
          <line x1="${margin.left - 8}" y1="${y}" x2="${margin.left + columnWidth + 8}" y2="${y}" stroke="rgba(45,35,25,0.12)" stroke-width="1"></line>
          <text x="${margin.left - 16}" y="${y + 4}" text-anchor="end" font-size="11" fill="#645544">${value}m</text>
        </g>
      `;
    })
    .join("");

  const groundwaterLine =
    Number.isFinite(groundwaterLevel) && groundwaterLevel >= 0 && groundwaterLevel <= maxDepth
      ? `
        <line x1="${margin.left - 18}" y1="${scaleY(groundwaterLevel)}" x2="${margin.left + columnWidth + 18}" y2="${scaleY(groundwaterLevel)}" stroke="#0f766e" stroke-width="3"></line>
        <text x="${margin.left + columnWidth + 28}" y="${scaleY(groundwaterLevel) - 8}" fill="#0f766e" font-size="12">地下水位 GL-${groundwaterLevel}m</text>
      `
      : "";

  dom.stratigraphyChart.innerHTML = `
    <svg class="stratigraphy-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="地層柱状図">
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="rgba(255,252,246,0.85)"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="#2d2319">地層柱状図</text>
      <text x="${margin.left}" y="${height - 8}" font-size="12" fill="#645544">候補層は実線、候補外は破線で表示</text>
      ${depthGuides}
      ${blocks}
      ${groundwaterLine}
    </svg>
  `;
}

function renderNValueChart(nValues, maxDepth, threshold) {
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
          <line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" stroke="rgba(45,35,25,0.12)" stroke-width="1"></line>
          <text x="${margin.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#645544">${value}m</text>
        </g>
      `;
    })
    .join("");

  const xGuides = Array.from({ length: Math.floor(maxN / 5) + 1 }, (_, value) => value * 5)
    .map((value) => {
      const x = scaleX(value);
      return `
        <g>
          <line x1="${x}" y1="${margin.top}" x2="${x}" y2="${height - margin.bottom}" stroke="rgba(45,35,25,0.08)" stroke-width="1"></line>
          <text x="${x}" y="${height - margin.bottom + 20}" text-anchor="middle" font-size="11" fill="#645544">${value}</text>
        </g>
      `;
    })
    .join("");

  const points = nValues
    .map((entry) => `${scaleX(entry.n)},${scaleY(entry.depth)}`)
    .join(" ");

  const circles = nValues
    .map((entry) => {
      const fill = entry.n > threshold ? "#9a5b2a" : "#0f766e";
      return `
        <g>
          <circle cx="${scaleX(entry.n)}" cy="${scaleY(entry.depth)}" r="5.5" fill="${fill}"></circle>
          <text x="${scaleX(entry.n) + 8}" y="${scaleY(entry.depth) - 8}" font-size="11" fill="#2d2319">N=${entry.n}</text>
        </g>
      `;
    })
    .join("");

  dom.nValueChart.innerHTML = `
    <svg class="nvalue-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="N値深度分布">
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="rgba(255,252,246,0.85)"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="#2d2319">N値深度分布</text>
      ${depthGuides}
      ${xGuides}
      <line x1="${scaleX(threshold)}" y1="${margin.top}" x2="${scaleX(threshold)}" y2="${height - margin.bottom}" stroke="#f4b860" stroke-width="3" stroke-dasharray="6 4"></line>
      <text x="${scaleX(threshold) + 8}" y="${margin.top + 16}" font-size="11" fill="#7a3b00">閾値 N=${threshold}</text>
      <polyline fill="none" stroke="#0f766e" stroke-width="2.5" points="${points}"></polyline>
      ${circles}
      <text x="${width / 2}" y="${height - 8}" text-anchor="middle" font-size="12" fill="#645544">N値</text>
    </svg>
  `;
}

function setOutputButtons(enabled) {
  dom.downloadJsonButton.disabled = !enabled;
  dom.downloadCsvButton.disabled = !enabled;
  dom.copyPromptButton.disabled = !enabled;
  dom.printButton.disabled = !enabled;
}

function persistDraft() {
  const snapshot = {
    ...collectPlainFields(),
    layers: rowsToObjects(dom.layerTableBody),
    nValues: rowsToObjects(dom.nValueTableBody),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

function restoreDraft() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return;
  }

  try {
    const snapshot = JSON.parse(raw);
    if (snapshot.layers?.length) {
      dom.layerTableBody.innerHTML = "";
      snapshot.layers.forEach((layer) => addLayerRow(layer));
    }
    if (snapshot.nValues?.length) {
      dom.nValueTableBody.innerHTML = "";
      snapshot.nValues.forEach((entry) => addNValueRow(entry));
    }
    Object.entries(snapshot).forEach(([key, value]) => {
      const element = document.querySelector(`#${key}`);
      if (element && typeof value !== "object") {
        element.value = value ?? "";
      }
    });
  } catch (error) {
    console.error("Failed to restore draft", error);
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
  window.localStorage.removeItem(STORAGE_KEY);
  document.querySelectorAll("input").forEach((input) => {
    if (input.type === "button") {
      return;
    }
    input.value = "";
  });
  document.querySelectorAll("select").forEach((select) => {
    select.selectedIndex = 0;
  });
  dom.layerTableBody.innerHTML = "";
  dom.nValueTableBody.innerHTML = "";
  initializeTables();
  dom.precheckSummary.textContent = "入力をクリアしました。";
  dom.warningList.innerHTML = "";
  dom.resultTableBody.innerHTML =
    '<tr><td colspan="15" class="empty-cell">モデル作成前です。</td></tr>';
  dom.aiResponse.textContent = "入力確認後の応答文をここに表示します。";
  dom.jsonOutput.textContent = '{"status":"waiting_for_input"}';
  dom.reportOutput.textContent = "レポートはモデル作成後に生成されます。";
  dom.stratigraphyChart.innerHTML = '<p class="empty-state">モデル作成後に柱状図を表示します。</p>';
  dom.nValueChart.innerHTML = '<p class="empty-state">モデル作成後にN値分布を表示します。</p>';
  setOutputButtons(false);
  state.latestResult = null;
}

function loadSampleData() {
  window.localStorage.removeItem(STORAGE_KEY);
  Object.entries(SAMPLE_DATA).forEach(([key, value]) => {
    const element = document.querySelector(`#${key}`);
    if (element && typeof value !== "object") {
      element.value = value;
    }
  });
  dom.layerTableBody.innerHTML = "";
  SAMPLE_DATA.layers.forEach((layer) => addLayerRow(layer));
  dom.nValueTableBody.innerHTML = "";
  SAMPLE_DATA.nValues.forEach((entry) => addNValueRow(entry));
  persistDraft();
}

function toCsv(layers) {
  const header = [
    "layer_id",
    "parent_layer_id",
    "top_depth_m",
    "bottom_depth_m",
    "thickness_m",
    "soil_name",
    "soil_classification",
    "unit_weight_kn_m3",
    "representative_n",
    "average_n",
    "min_n",
    "saturation",
    "total_overburden_kn_m2",
    "effective_overburden_kn_m2",
    "candidate",
    "liquefaction_screening_status",
    "missing_items",
    "notes",
  ];

  const rows = layers.map((layer) => [
    layer.layer_id,
    layer.parent_layer_id,
    layer.top_depth_m,
    layer.bottom_depth_m,
    layer.thickness_m,
    layer.soil_name,
    layer.soil_classification,
    layer.unit_weight_kn_m3,
    layer.representative_n,
    layer.average_n,
    layer.min_n,
    layer.saturation,
    layer.total_overburden_kn_m2,
    layer.effective_overburden_kn_m2,
    layer.candidate,
    layer.liquefaction_screening_status,
    layer.missing_items.join("|"),
    layer.notes.join("|"),
  ]);

  return [header, ...rows]
    .map((row) => row.map((cell) => csvEscape(cell)).join(","))
    .join("\n");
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

function parseOptionalNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isEarthquakeCaseReady(project) {
  return (
    Number.isFinite(project.designHorizontalCoefficient) ||
    Number.isFinite(project.design_horizontal_coefficient) ||
    Number.isFinite(project.maxAcceleration) ||
    Number.isFinite(project.max_acceleration_gal) ||
    Number.isFinite(project.magnitude) ||
    Number.isFinite(project.regionalFactor) ||
    Number.isFinite(project.regional_factor) ||
    Boolean(project.groundType || project.ground_type)
  );
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function unique(list) {
  return [...new Set(list)];
}

function formatMaybeNumber(value) {
  return Number.isFinite(value) ? String(round(value, 2)) : "-";
}

function csvEscape(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function nearlyEqual(a, b, epsilon = 1e-6) {
  return Math.abs(a - b) <= epsilon;
}

function debounce(callback, delay) {
  let timerId = 0;
  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => callback(...args), delay);
  };
}
