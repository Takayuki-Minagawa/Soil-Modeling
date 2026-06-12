// Unit tests for DOM-independent modules of the liquefaction model studio.
// Run with: node tests/run-tests.mjs  (Node v22+, ESM, no external dependencies)

import assert from "node:assert/strict";

import {
  round,
  average,
  unique,
  formatMaybeNumber,
  csvEscape,
  escapeHtml,
  nearlyEqual,
  parseOptionalNumber,
  parseNumber,
  containsSandAndClay,
} from "../site/js/utils.js";
import { setLanguage, getLanguage, t, formatMissingItems } from "../site/js/i18n.js";
import {
  validateInput,
  normalizeData,
  buildModel,
  splitLayersByGroundwater,
  assignNValues,
  calculateStress,
  screenLayers,
  isEarthquakeCaseReady,
} from "../site/js/model.js";
import { buildOutputs } from "../site/js/outputs.js";
import { getSampleData } from "../site/js/samples.js";

// ---------------------------------------------------------------------------
// Minimal test harness
// ---------------------------------------------------------------------------
const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error });
  }
}

// ---------------------------------------------------------------------------
// Helpers (data shapes mirror app.js collectFormData: rows are string-valued)
// ---------------------------------------------------------------------------
function makeProject(overrides = {}) {
  return {
    projectName: "test",
    siteName: "",
    boreholeId: "BH-1",
    groundElevation: null,
    projectNote: "",
    groundwaterLevel: 1.0,
    waterLevelBasis: "",
    observationDate: "",
    seasonalConsideration: "",
    calculationMethod: "RoadBridge_2017",
    nThreshold: 20,
    designHorizontalCoefficient: null,
    maxAcceleration: null,
    magnitude: 7.5,
    regionalFactor: null,
    groundType: "",
    assumptionNote: "",
    ...overrides,
  };
}

function makeLayerRow(overrides = {}) {
  return {
    layer_id: "L1",
    soil_name: "砂",
    thickness: "2.0",
    unit_weight: "18",
    fc: "",
    ip: "",
    d50: "",
    d10: "",
    geological_age: "",
    note: "",
    ...overrides,
  };
}

function makeNValueRow(overrides = {}) {
  return { depth: "1.0", n: "10", special: "", note: "", ...overrides };
}

function makeValidData() {
  return {
    project: makeProject(),
    layers: [makeLayerRow()],
    nValues: [makeNValueRow()],
  };
}

// Base (pre-split) layer for direct calls into splitLayersByGroundwater etc.
function makeBaseLayer(layerId, top, bottom, overrides = {}) {
  return {
    layer_id: layerId,
    parent_layer_id: layerId,
    soil_name: "砂",
    normalized_soil: "sand",
    is_candidate_soil: true,
    needs_soil_review: false,
    thickness: round(bottom - top),
    unit_weight: 18,
    fc: null,
    ip: null,
    d50: null,
    d10: null,
    top_depth_m: top,
    bottom_depth_m: bottom,
    center_depth_m: round((top + bottom) / 2),
    is_split: false,
    saturation: "unsaturated",
    ...overrides,
  };
}

// Layer shape expected by screenLayers (post assignNValues/calculateStress).
function makeScreenLayer(overrides = {}) {
  return {
    ...makeBaseLayer("L1", 1, 3),
    saturation: "saturated",
    fc: 10,
    ip: 5,
    d50: 0.3,
    d10: 0.05,
    notes: [],
    n_values: [],
    n_statistics: { count: 1, average: 10, minimum: 10, representative: 10 },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// utils.js
// ---------------------------------------------------------------------------
test("utils.round: default 3 digits and explicit digits", () => {
  assert.equal(round(1.23456), 1.235);
  assert.equal(round(3.14159, 2), 3.14);
  assert.equal(round(2.0), 2);
  assert.equal(round(1.5, 0), 2);
});

test("utils.average: arithmetic mean", () => {
  assert.equal(average([1, 2, 3]), 2);
  assert.equal(average([4]), 4);
  assert.equal(average([1.5, 2.5]), 2);
});

test("utils.unique: removes duplicates, keeps order", () => {
  assert.deepEqual(unique([1, 2, 2, 3, 1]), [1, 2, 3]);
  assert.deepEqual(unique(["a", "a"]), ["a"]);
  assert.deepEqual(unique([]), []);
});

test("utils.formatMaybeNumber: rounds to 2 digits, dash for non-finite", () => {
  assert.equal(formatMaybeNumber(1.234), "1.23");
  assert.equal(formatMaybeNumber(18), "18");
  assert.equal(formatMaybeNumber(null), "-");
  assert.equal(formatMaybeNumber(NaN), "-");
  assert.equal(formatMaybeNumber(undefined), "-");
});

test("utils.csvEscape: wraps in quotes and doubles embedded quotes", () => {
  assert.equal(csvEscape("plain"), '"plain"');
  assert.equal(csvEscape('say "hi"'), '"say ""hi"""');
  assert.equal(csvEscape(null), '""');
  assert.equal(csvEscape(undefined), '""');
  assert.equal(csvEscape(12.5), '"12.5"');
});

test("utils.escapeHtml: escapes & < > \" '", () => {
  assert.equal(escapeHtml(`<a href="x">&'</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  assert.equal(escapeHtml("&"), "&amp;");
  assert.equal(escapeHtml("<"), "&lt;");
  assert.equal(escapeHtml(">"), "&gt;");
  assert.equal(escapeHtml('"'), "&quot;");
  assert.equal(escapeHtml("'"), "&#39;");
});

test("utils.nearlyEqual: tolerance comparison", () => {
  assert.equal(nearlyEqual(0.1 + 0.2, 0.3), true);
  assert.equal(nearlyEqual(1.2, 1.2), true);
  assert.equal(nearlyEqual(1, 1.1), false);
  assert.equal(nearlyEqual(1, 1.5, 0.6), true);
});

test("utils.parseOptionalNumber: empty -> null, numeric string -> number, non-numeric -> null", () => {
  assert.equal(parseOptionalNumber(""), null);
  assert.equal(parseOptionalNumber(null), null);
  assert.equal(parseOptionalNumber(undefined), null);
  assert.equal(parseOptionalNumber("3.5"), 3.5);
  assert.equal(parseOptionalNumber("-2"), -2);
  assert.equal(parseOptionalNumber("0"), 0);
  assert.equal(parseOptionalNumber("abc"), null);
  assert.equal(parseOptionalNumber("1/2"), null);
});

test("utils.parseNumber: empty -> null so required-field validation fires", () => {
  assert.equal(parseNumber(""), null);
  assert.equal(parseNumber(null), null);
  assert.equal(parseNumber(undefined), null);
  assert.equal(parseNumber("2.5"), 2.5);
  assert.equal(parseNumber("0"), 0);
  assert.equal(parseNumber("abc"), null);
});

test("utils.containsSandAndClay: detects mixed sand+clay descriptions", () => {
  assert.equal(containsSandAndClay("砂質粘土"), true);
  assert.equal(containsSandAndClay("clayey sand"), true);
  assert.equal(containsSandAndClay("Sandy CLAY"), true);
  assert.equal(containsSandAndClay("砂"), false);
  assert.equal(containsSandAndClay("粘土"), false);
  assert.equal(containsSandAndClay("silt"), false);
});

// ---------------------------------------------------------------------------
// i18n.js
// ---------------------------------------------------------------------------
test("i18n.setLanguage/getLanguage: switches language, falls back to ja for unknown", () => {
  setLanguage("en");
  assert.equal(getLanguage(), "en");
  setLanguage("ja");
  assert.equal(getLanguage(), "ja");
  setLanguage("xx");
  assert.equal(getLanguage(), "ja");
});

test("i18n.t: replaces {row} style placeholders", () => {
  setLanguage("ja");
  const jaMessage = t("errors.thicknessPositive", { row: 2 });
  assert.equal(typeof jaMessage, "string");
  assert.ok(jaMessage.includes("2"));
  assert.ok(!jaMessage.includes("{row}"));

  setLanguage("en");
  const enMessage = t("errors.thicknessPositive", { row: 7 });
  assert.ok(enMessage.includes("7"));
  assert.ok(!enMessage.includes("{row}"));
  setLanguage("ja");
});

test("i18n.t: unknown key returns the key string", () => {
  setLanguage("ja");
  assert.equal(t("nope.not.a.key"), "nope.not.a.key");
  assert.equal(t("errors"), "errors"); // non-string node -> key
});

test("i18n.formatMissingItems: ja uses '、', en uses ', '", () => {
  setLanguage("ja");
  assert.equal(formatMissingItems(["fc", "ip"]), "FC、IP");
  setLanguage("en");
  assert.equal(formatMissingItems(["fc", "ip"]), "FC, IP");
  setLanguage("ja");
});

// ---------------------------------------------------------------------------
// model.js: validateInput
// ---------------------------------------------------------------------------
test("validateInput: valid data produces zero errors", () => {
  setLanguage("ja");
  const { errors } = validateInput(makeValidData());
  assert.deepEqual(errors, []);
});

test("validateInput: missing groundwater level produces error", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.project.groundwaterLevel = null;
  const { errors } = validateInput(data);
  assert.ok(errors.includes(t("errors.groundwaterRequired")));
});

test("validateInput: zero layers produces error", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.layers = [];
  const { errors } = validateInput(data);
  assert.ok(errors.includes(t("errors.atLeastOneLayer")));
});

test("validateInput: zero N-values produces error", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.nValues = [];
  const { errors } = validateInput(data);
  assert.ok(errors.includes(t("errors.atLeastOneNValue")));
});

test("validateInput: zero thickness produces error", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.layers = [makeLayerRow({ thickness: "0" })];
  const { errors } = validateInput(data);
  assert.ok(errors.includes(t("errors.thicknessPositive", { row: 1 })));
});

test("validateInput: negative N-value produces error", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.nValues = [makeNValueRow({ n: "-5" })];
  const { errors } = validateInput(data);
  assert.ok(errors.includes(t("errors.nNegative", { row: 1 })));
});

test("validateInput: unit weight out of range (<5 or >30) produces warning, not error", () => {
  setLanguage("ja");
  const low = makeValidData();
  low.layers = [makeLayerRow({ unit_weight: "4" })];
  const lowResult = validateInput(low);
  assert.ok(lowResult.warnings.includes(t("warnings.unitWeightRange", { row: 1, value: 4 })));
  assert.deepEqual(lowResult.errors, []);

  const high = makeValidData();
  high.layers = [makeLayerRow({ unit_weight: "31" })];
  const highResult = validateInput(high);
  assert.ok(highResult.warnings.includes(t("warnings.unitWeightRange", { row: 1, value: 31 })));
  assert.deepEqual(highResult.errors, []);

  const okResult = validateInput(makeValidData()); // unit_weight 18
  assert.ok(!okResult.warnings.some((w) => w === t("warnings.unitWeightRange", { row: 1, value: 18 })));
});

// ---------------------------------------------------------------------------
// model.js: buildModel + splitLayersByGroundwater
// ---------------------------------------------------------------------------
test("buildModel: groundwater inside L2 splits it into unsaturated L2a and saturated L2b", () => {
  setLanguage("ja");
  const data = {
    project: makeProject({ groundwaterLevel: 2.3 }),
    layers: [
      makeLayerRow({ layer_id: "L1", soil_name: "埋土", thickness: "1.2", unit_weight: "18" }),
      makeLayerRow({ layer_id: "L2", soil_name: "砂", thickness: "3.8", unit_weight: "18.6" }),
    ],
    nValues: [makeNValueRow({ depth: "1.0", n: "4" }), makeNValueRow({ depth: "3.0", n: "8" })],
  };
  const modeled = buildModel(normalizeData(data));
  assert.equal(modeled.maxDepth, 5);
  assert.deepEqual(
    modeled.layers.map((layer) => layer.layer_id),
    ["L1", "L2a", "L2b"]
  );

  const [l1, l2a, l2b] = modeled.layers;
  assert.equal(l1.saturation, "unsaturated");
  assert.equal(l1.is_split, false);

  assert.equal(l2a.saturation, "unsaturated");
  assert.equal(l2a.top_depth_m, 1.2);
  assert.equal(l2a.bottom_depth_m, 2.3);
  assert.equal(l2a.thickness, 1.1);
  assert.equal(l2a.is_split, true);
  assert.equal(l2a.parent_layer_id, "L2");

  assert.equal(l2b.saturation, "saturated");
  assert.equal(l2b.top_depth_m, 2.3);
  assert.equal(l2b.bottom_depth_m, 5);
  assert.equal(l2b.thickness, 2.7);
  assert.equal(l2b.is_split, true);
  assert.equal(l2b.parent_layer_id, "L2");
});

test("splitLayersByGroundwater: groundwater level <= 0 marks all layers saturated", () => {
  const layers = [makeBaseLayer("L1", 0, 1.2), makeBaseLayer("L2", 1.2, 5)];
  for (const gw of [0, -0.5]) {
    const split = splitLayersByGroundwater(layers, gw);
    assert.equal(split.length, 2);
    assert.ok(split.every((layer) => layer.saturation === "saturated"));
    assert.ok(split.every((layer) => layer.is_split === false));
  }
});

test("splitLayersByGroundwater: groundwater at a layer boundary does not split", () => {
  const layers = [makeBaseLayer("L1", 0, 1.2), makeBaseLayer("L2", 1.2, 5)];
  const split = splitLayersByGroundwater(layers, 1.2);
  assert.equal(split.length, 2);
  assert.deepEqual(
    split.map((layer) => layer.layer_id),
    ["L1", "L2"]
  );
  assert.equal(split[0].saturation, "unsaturated");
  assert.equal(split[1].saturation, "saturated");
  assert.ok(split.every((layer) => layer.is_split === false));
});

// ---------------------------------------------------------------------------
// model.js: assignNValues
// ---------------------------------------------------------------------------
test("assignNValues: depths inside layers are assigned to the correct layer; representative = min N", () => {
  const layers = [makeBaseLayer("L1", 0, 2), makeBaseLayer("L2", 2, 6)];
  const nValues = [
    { depth: 1.0, n: 12, special: "", note: "" },
    { depth: 3.0, n: 9, special: "", note: "" },
    { depth: 5.0, n: 4, special: "", note: "" },
  ];
  const [l1, l2] = assignNValues(layers, nValues);

  assert.equal(l1.n_values.length, 1);
  assert.equal(l1.n_values[0].depth, 1.0);
  assert.equal(l1.n_statistics.representative, 12);
  assert.equal(l1.n_statistics.minimum, 12);
  assert.equal(l1.n_statistics.average, 12);

  assert.equal(l2.n_values.length, 2);
  assert.deepEqual(
    l2.n_values.map((entry) => entry.depth),
    [3.0, 5.0]
  );
  assert.equal(l2.n_statistics.representative, 4); // min of 9 and 4
  assert.equal(l2.n_statistics.average, 6.5);
  assert.equal(l2.notes.length, 0);
});

test("assignNValues: N-value on a layer boundary gets nBoundary note (in both adjacent layers)", () => {
  const layers = [makeBaseLayer("L1", 0, 2), makeBaseLayer("L2", 2, 6)];
  const nValues = [{ depth: 2.0, n: 10, special: "", note: "" }];
  const [l1, l2] = assignNValues(layers, nValues);

  // Lower boundary of L1
  assert.equal(l1.n_values.length, 1);
  assert.ok(l1.notes.some((note) => note.key === "notes.nBoundary" && note.params.depth === 2));

  // Upper boundary of L2 (top !== 0)
  assert.equal(l2.n_values.length, 1);
  assert.ok(l2.notes.some((note) => note.key === "notes.nBoundary" && note.params.depth === 2));
});

test("assignNValues: layer without N-values gets nMissing note and representative=null", () => {
  const layers = [makeBaseLayer("L1", 0, 2), makeBaseLayer("L2", 2, 6)];
  const nValues = [{ depth: 1.0, n: 8, special: "", note: "" }];
  const [, l2] = assignNValues(layers, nValues);

  assert.equal(l2.n_values.length, 0);
  assert.ok(l2.notes.some((note) => note.key === "notes.nMissing"));
  assert.equal(l2.n_statistics.representative, null);
  assert.equal(l2.n_statistics.average, null);
  assert.equal(l2.n_statistics.minimum, null);
  assert.equal(l2.n_statistics.count, 0);
});

// ---------------------------------------------------------------------------
// model.js: calculateStress
// ---------------------------------------------------------------------------
test("calculateStress: single saturated layer, gamma=18, thickness 2m, gw=0 -> sigma_v=18, u=9.81, sigma'_v=8.19 at center", () => {
  const layer = makeBaseLayer("L1", 0, 2, { unit_weight: 18, saturation: "saturated" });
  const [result] = calculateStress([layer], 0);
  assert.equal(result.total_overburden_kn_m2, 18);
  assert.equal(result.pore_pressure_kn_m2, 9.81);
  assert.equal(result.effective_overburden_kn_m2, 8.19);
});

test("calculateStress: stress accumulates across layers; unsaturated layer has zero pore pressure", () => {
  // L1: 0-2m gamma=18 (unsaturated, gw=2), L2: 2-4m gamma=20 (saturated)
  const layers = [
    makeBaseLayer("L1", 0, 2, { unit_weight: 18, saturation: "unsaturated" }),
    makeBaseLayer("L2", 2, 4, { unit_weight: 20, saturation: "saturated" }),
  ];
  const [l1, l2] = calculateStress(layers, 2);

  // L1 center 1m: 18*1 = 18 total, u=0
  assert.equal(l1.total_overburden_kn_m2, 18);
  assert.equal(l1.pore_pressure_kn_m2, 0);
  assert.equal(l1.effective_overburden_kn_m2, 18);

  // L2 center 3m: 18*2 + 20*1 = 56 total, u = 9.81*(3-2) = 9.81, eff = 46.19
  assert.equal(l2.total_overburden_kn_m2, 56);
  assert.equal(l2.pore_pressure_kn_m2, 9.81);
  assert.equal(l2.effective_overburden_kn_m2, 46.19);
});

// ---------------------------------------------------------------------------
// model.js: screenLayers
// ---------------------------------------------------------------------------
test("screenLayers: saturated sandy layer with N <= threshold within GL-20m is a candidate", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer(); // saturated sand, rep N = 10, top 1m, all params present
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, true);
  // All inputs present and earthquake case ready -> no missing items -> "possible"
  assert.equal(screened.liquefaction_screening.status, "possible");
  assert.deepEqual(screened.liquefaction_screening.missing_items, []);
  assert.ok(screened.liquefaction_screening.reasons.some((r) => r.key === "reasons.nThreshold"));
});

test("screenLayers: N above threshold is not a candidate", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer({
    n_statistics: { count: 1, average: 30, minimum: 30, representative: 30 },
  });
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, false);
  assert.ok(screened.liquefaction_screening.reasons.some((r) => r.key === "reasons.nTooHigh"));
});

test("screenLayers: clay layer is not a candidate and is marked for review", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer({
    soil_name: "粘土",
    normalized_soil: "clay",
    is_candidate_soil: false,
    needs_soil_review: true,
  });
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, false);
  assert.equal(screened.liquefaction_screening.status, "review");
  assert.equal(screened.needs_engineer_review, true);
  assert.ok(screened.liquefaction_screening.reasons.some((r) => r.key === "reasons.nonCandidateSoil"));
});

test("screenLayers: layer starting below GL-20m is not a candidate", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer({ top_depth_m: 21, bottom_depth_m: 24, center_depth_m: 22.5 });
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, false);
  assert.ok(screened.liquefaction_screening.reasons.some((r) => r.key === "reasons.tooDeep"));
});

test("screenLayers: unsaturated layer is not a candidate", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer({ saturation: "unsaturated" });
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, false);
  assert.ok(screened.liquefaction_screening.reasons.some((r) => r.key === "reasons.aboveWater"));
});

test("screenLayers: candidate with missing optional inputs gets status 'candidate'", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer({ fc: null, ip: null });
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, true);
  assert.equal(screened.liquefaction_screening.status, "candidate");
  assert.ok(screened.liquefaction_screening.missing_items.includes("fc"));
  assert.ok(screened.liquefaction_screening.missing_items.includes("ip"));
});

// ---------------------------------------------------------------------------
// model.js: isEarthquakeCaseReady
// ---------------------------------------------------------------------------
test("isEarthquakeCaseReady: empty conditions -> false, magnitude only -> true", () => {
  assert.equal(isEarthquakeCaseReady({}), false);
  assert.equal(
    isEarthquakeCaseReady({
      designHorizontalCoefficient: null,
      maxAcceleration: null,
      magnitude: null,
      regionalFactor: null,
      groundType: "",
    }),
    false
  );
  assert.equal(isEarthquakeCaseReady({ magnitude: 7.3 }), true);
  assert.equal(isEarthquakeCaseReady({ maxAcceleration: 250 }), true);
  assert.equal(isEarthquakeCaseReady({ groundType: "第二種地盤" }), true);
});

// ---------------------------------------------------------------------------
// outputs.js: full pipeline with sample data (ja and en)
// ---------------------------------------------------------------------------
function csvColumnCount(line) {
  // Cells are always wrapped in double quotes with "" as the escape.
  const matches = line.match(/"(?:[^"]|"")*"/g);
  return matches ? matches.length : 0;
}

for (const lang of ["ja", "en"]) {
  test(`outputs.buildOutputs (${lang}): sample data pipeline produces valid JSON, CSV, and texts`, () => {
    setLanguage(lang);
    const sample = getSampleData();
    const { layers, nValues, ...project } = sample;
    const data = { project, layers, nValues };

    const validation = validateInput(data);
    assert.deepEqual(validation.errors, []);

    const normalized = normalizeData(data);
    const modeled = buildModel(normalized);
    const result = buildOutputs(normalized, modeled, validation.warnings);

    // jsonText is parseable with project / model / layers structure
    const parsed = JSON.parse(result.jsonText);
    assert.equal(typeof parsed.project, "object");
    assert.equal(typeof parsed.model, "object");
    assert.ok(Array.isArray(parsed.model.layers));
    assert.ok(parsed.model.layers.length > 0);
    assert.equal(parsed.project.language, lang);
    assert.equal(parsed.model.type, "1D_geotechnical_liquefaction_model");
    // Sample groundwater 2.3m sits inside L2 (1.2-5.0m) -> split expected
    assert.ok(parsed.model.layers.some((layer) => layer.layer_id === "L2a"));
    assert.ok(parsed.model.layers.some((layer) => layer.layer_id === "L2b"));

    // csvText: header column count matches every data row
    const csvLines = result.csvText.split("\n");
    assert.ok(csvLines.length >= 2);
    const headerColumns = csvColumnCount(csvLines[0]);
    assert.ok(headerColumns > 0);
    csvLines.forEach((line, index) => {
      assert.equal(
        csvColumnCount(line),
        headerColumns,
        `CSV row ${index} has ${csvColumnCount(line)} columns, expected ${headerColumns}`
      );
    });

    // aiResponse / reportText / aiPrompt are non-empty strings
    for (const key of ["aiResponse", "reportText", "aiPrompt"]) {
      assert.equal(typeof result[key], "string", `${key} should be a string`);
      assert.ok(result[key].trim().length > 0, `${key} should be non-empty`);
    }
  });
}

setLanguage("ja");

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
const passed = results.filter((entry) => entry.ok);
const failed = results.filter((entry) => !entry.ok);

for (const entry of results) {
  console.log(`${entry.ok ? "PASS" : "FAIL"}  ${entry.name}`);
  if (!entry.ok) {
    console.error(entry.error?.stack || entry.error);
  }
}

console.log("");
console.log(`Total: ${results.length}, Passed: ${passed.length}, Failed: ${failed.length}`);

if (failed.length > 0) {
  process.exitCode = 1;
}
