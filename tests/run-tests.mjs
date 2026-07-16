// Unit tests for DOM-independent modules of the liquefaction model studio.
// Run with: node tests/run-tests.mjs  (Node v22+, ESM, no external dependencies)

import assert from "node:assert/strict";

import {
  round,
  average,
  unique,
  formatMaybeNumber,
  formatModelDepth,
  csvEscape,
  escapeHtml,
  nearlyEqual,
  parseOptionalNumber,
  parseNumber,
  containsSandAndClay,
  buildAxisTicks,
} from "../site/js/utils.js";
import { setLanguage, getLanguage, t, formatMissingItems } from "../site/js/i18n.js";
import { TRANSLATIONS } from "../site/js/translations.js";
import {
  validateInput,
  normalizeData,
  normalizeSoil,
  buildModel,
  splitLayersAtScreeningDepth,
  splitLayersByGroundwater,
  assignNValues,
  calculateStress,
  screenLayers,
  collectGlobalMissingItems,
  isEarthquakeCaseReady,
} from "../site/js/model.js";
import { buildOutputs } from "../site/js/outputs.js";
import { getSampleData } from "../site/js/samples.js";
import { OUTPUT_SCHEMA_VERSION } from "../site/js/constants.js";
import { decideDraftRestore, decideDraftReplacement } from "../site/js/draft-state.js";
import {
  isPlainObject,
  readJsonStorage,
  readJsonStorageResult,
  writeJsonStorage,
  removeStorageItem,
  isValidDraftStorage,
  MAX_DRAFT_ROWS,
  MAX_DRAFT_VALUE_LENGTH,
} from "../site/js/storage.js";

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
    designHorizontalCoefficient: 0.2,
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

test("utils.formatModelDepth: preserves 1 mm layers and half-millimetre centers", () => {
  assert.equal(formatModelDepth(1, 3), "1.00");
  assert.equal(formatModelDepth(0.001, 3), "0.001");
  assert.equal(formatModelDepth(0.0005, 4), "0.0005");
  assert.equal(formatModelDepth(-0, 3), "0.00");
  assert.equal(formatModelDepth(Number.NaN, 3), "-");
});

test("utils.csvEscape: wraps in quotes and doubles embedded quotes", () => {
  assert.equal(csvEscape("plain"), '"plain"');
  assert.equal(csvEscape('say "hi"'), '"say ""hi"""');
  assert.equal(csvEscape(null), '""');
  assert.equal(csvEscape(undefined), '""');
  assert.equal(csvEscape(12.5), '"12.5"');
});

test("utils.csvEscape: neutralizes spreadsheet formulas in strings but preserves numbers", () => {
  assert.equal(csvEscape("=1+1"), '"\'=1+1"');
  assert.equal(csvEscape("+SUM(A1:A2)"), '"\'+SUM(A1:A2)"');
  assert.equal(csvEscape("-cmd"), '"\'-cmd"');
  assert.equal(csvEscape("@formula"), '"\'@formula"');
  assert.equal(csvEscape("\t=1+1"), '"\'\t=1+1"');
  assert.equal(csvEscape(-12.5), '"-12.5"');
});

test("utils.buildAxisTicks: bounds tick counts even for extreme values", () => {
  for (const maximum of [0.01, 3, 20, 1_000_000_000]) {
    const ticks = buildAxisTicks(maximum, 11);
    assert.ok(ticks.length > 0);
    assert.ok(ticks.length <= 11);
    assert.equal(ticks[0], 0);
    assert.ok(ticks.every(Number.isFinite));
    assert.ok(ticks.every((value, index) => index === 0 || value > ticks[index - 1]));
    assert.ok(ticks.at(-1) <= maximum);
  }
  assert.deepEqual(buildAxisTicks(0), []);
  assert.deepEqual(buildAxisTicks(Number.POSITIVE_INFINITY), []);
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

test("i18n translations: Japanese and English expose identical key paths", () => {
  const flattenKeys = (value, prefix = "") =>
    Object.entries(value).flatMap(([key, child]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return child && typeof child === "object" && !Array.isArray(child)
        ? flattenKeys(child, path)
        : [path];
    });

  assert.deepEqual(flattenKeys(TRANSLATIONS.ja).sort(), flattenKeys(TRANSLATIONS.en).sort());
});

// ---------------------------------------------------------------------------
// storage.js
// ---------------------------------------------------------------------------
test("storage adapter: safely reads, writes, removes, and rejects malformed JSON", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };

  assert.equal(writeJsonStorage(storage, "draft", { layers: [] }), true);
  assert.deepEqual(readJsonStorage(storage, "draft"), { layers: [] });
  assert.equal(removeStorageItem(storage, "draft"), true);
  assert.equal(readJsonStorage(storage, "draft"), null);

  values.set("broken", "{not-json");
  assert.equal(readJsonStorage(storage, "broken"), null);
  assert.deepEqual(readJsonStorageResult(storage, "broken"), {
    status: "malformed",
    value: null,
  });
  assert.deepEqual(readJsonStorageResult(storage, "missing"), {
    status: "missing",
    value: null,
  });
  assert.equal(isPlainObject({}), true);
  assert.equal(isPlainObject([]), false);
  assert.equal(isPlainObject(null), false);
});

test("storage adapter: storage access failures never escape", () => {
  const throwingStorage = () => {
    throw new Error("storage disabled");
  };
  assert.equal(readJsonStorage(throwingStorage, "key"), null);
  assert.deepEqual(readJsonStorageResult(throwingStorage, "key"), {
    status: "unavailable",
    value: null,
  });
  assert.equal(writeJsonStorage(throwingStorage, "key", {}), false);
  assert.equal(removeStorageItem(throwingStorage, "key"), false);
});

test("storage draft validation: rejects oversized data without silently deleting the stored value", () => {
  const schema = {
    plainFieldIds: ["projectName"],
    layerFieldKeys: ["layer_id"],
    nValueFieldKeys: ["depth"],
  };
  const validDraft = {
    projectName: "x".repeat(MAX_DRAFT_VALUE_LENGTH),
    layers: Array.from({ length: MAX_DRAFT_ROWS }, () => ({ layer_id: "L" })),
    nValues: [],
  };
  assert.equal(isValidDraftStorage(validDraft, schema), true);
  assert.equal(
    isValidDraftStorage(
      { ...validDraft, layers: [...validDraft.layers, { layer_id: "overflow" }] },
      schema
    ),
    false
  );
  assert.equal(
    isValidDraftStorage(
      {
        ...validDraft,
        layers: [],
        nValues: Array.from({ length: MAX_DRAFT_ROWS + 1 }, () => ({ depth: "1" })),
      },
      schema
    ),
    false
  );
  assert.equal(
    isValidDraftStorage(
      { ...validDraft, projectName: "x".repeat(MAX_DRAFT_VALUE_LENGTH + 1), layers: [] },
      schema
    ),
    false
  );
  assert.equal(
    isValidDraftStorage(
      { ...validDraft, layers: [{ layer_id: "x".repeat(MAX_DRAFT_VALUE_LENGTH + 1) }] },
      schema
    ),
    false
  );

  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const oversizedDraft = {
    projectName: "test",
    layers: Array.from({ length: MAX_DRAFT_ROWS + 1 }, () => ({ layer_id: "L" })),
    nValues: [],
  };
  writeJsonStorage(storage, "draft", oversizedDraft);
  const restored = readJsonStorage(storage, "draft");
  assert.equal(isValidDraftStorage(restored, schema), false);
  assert.deepEqual(readJsonStorage(storage, "draft"), oversizedDraft);
});

test("draft state: malformed or invalid snapshots stay blocked until a valid write succeeds", () => {
  assert.equal(decideDraftRestore({ readStatus: "missing" }), "missing");
  assert.equal(decideDraftRestore({ readStatus: "unavailable" }), "unavailable");
  assert.equal(
    decideDraftRestore({ readStatus: "malformed", snapshotValid: false }),
    "block"
  );
  assert.equal(decideDraftRestore({ readStatus: "ok", snapshotValid: false }), "block");
  assert.equal(decideDraftRestore({ readStatus: "ok", snapshotValid: true }), "restore");

  assert.equal(
    decideDraftReplacement({ blocked: true, snapshotValid: false, writeSucceeded: false }),
    "remain-blocked"
  );
  assert.equal(
    decideDraftReplacement({ blocked: true, snapshotValid: true, writeSucceeded: false }),
    "remain-blocked"
  );
  assert.equal(
    decideDraftReplacement({ blocked: true, snapshotValid: true, writeSucceeded: true }),
    "replaced"
  );
  assert.equal(
    decideDraftReplacement({ blocked: false, snapshotValid: true, writeSucceeded: true }),
    "not-blocked"
  );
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

test("validateInput: rejects groundwater above GL 0 because no hydraulic-head mode is defined", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.project.groundwaterLevel = -0.5;
  const { errors } = validateInput(data);
  assert.ok(errors.includes(t("errors.groundwaterNonNegative")));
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

test("validateInput: implausible but unsaturated unit weight warns without a saturation error", () => {
  setLanguage("ja");
  const low = makeValidData();
  low.project.groundwaterLevel = 3;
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

test("validateInput: saturated layer unit weight must exceed water unit weight", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.project.groundwaterLevel = 0;
  data.layers = [makeLayerRow({ unit_weight: "9.81" })];
  const { errors } = validateInput(data);
  assert.ok(
    errors.includes(
      t("errors.saturatedUnitWeightAboveWater", { row: 1, value: 9.81, min: 9.81 })
    )
  );

  const boundaryOnly = makeValidData();
  boundaryOnly.project.groundwaterLevel = 1.9996;
  boundaryOnly.layers = [makeLayerRow({ thickness: "2", unit_weight: "9.81" })];
  assert.ok(
    !validateInput(boundaryOnly).errors.includes(
      t("errors.saturatedUnitWeightAboveWater", { row: 1, value: 9.81, min: 9.81 })
    )
  );
});

test("validateInput: rejects non-physical layer and screening values", () => {
  setLanguage("ja");
  const cases = [
    [makeLayerRow({ thickness: "0.001" }), "errors.thicknessMinimum"],
    [makeLayerRow({ unit_weight: "0" }), "errors.unitWeightPositive"],
    [makeLayerRow({ fc: "101" }), "errors.fcRange"],
    [makeLayerRow({ ip: "-1" }), "errors.ipNonNegative"],
    [makeLayerRow({ d50: "0" }), "errors.d50Positive"],
    [makeLayerRow({ d10: "-0.1" }), "errors.d10Positive"],
    [makeLayerRow({ d50: "0.1", d10: "0.2" }), "errors.d10NotGreaterThanD50"],
  ];

  cases.forEach(([layer, errorKey]) => {
    const data = makeValidData();
    data.layers = [layer];
    assert.ok(
      validateInput(data).errors.some((message) => message === t(errorKey, { row: 1, min: 0.01 })),
      `${errorKey} should be reported`
    );
  });

  const invalidThreshold = makeValidData();
  invalidThreshold.project.nThreshold = 0;
  assert.ok(validateInput(invalidThreshold).errors.includes(t("errors.nThresholdPositive")));
});

test("validateInput: rejects duplicate layer IDs and non-positive earthquake inputs", () => {
  setLanguage("ja");
  const duplicate = makeValidData();
  duplicate.layers = [
    makeLayerRow({ layer_id: "L1" }),
    makeLayerRow({ layer_id: "L1" }),
  ];
  assert.ok(
    validateInput(duplicate).errors.includes(t("errors.duplicateLayerId", { id: "L1" }))
  );

  const invalidEarthquake = makeValidData();
  invalidEarthquake.project = makeProject({
    designHorizontalCoefficient: -0.1,
    maxAcceleration: 0,
    magnitude: -7,
    regionalFactor: -1,
  });
  const { errors } = validateInput(invalidEarthquake);
  for (const key of [
    "errors.designHorizontalCoefficientPositive",
    "errors.maxAccelerationPositive",
    "errors.magnitudePositive",
    "errors.regionalFactorPositive",
  ]) {
    assert.ok(errors.includes(t(key)), `${key} should be reported`);
  }
});

test("validateInput: validates special N-value combinations and earthquake plausibility ranges", () => {
  setLanguage("ja");
  const data = makeValidData();
  data.project.designHorizontalCoefficient = 1.01;
  data.project.maxAcceleration = 0.2;
  data.project.magnitude = 10.1;
  data.project.regionalFactor = 2.01;
  data.nValues = [
    makeNValueRow({ n: "50", special: "over_50" }),
    makeNValueRow({ depth: "1.5", n: "10", special: "unsupported" }),
  ];
  const { errors } = validateInput(data);
  for (const key of [
    "errors.designHorizontalCoefficientRange",
    "errors.maxAccelerationRange",
    "errors.magnitudeRange",
    "errors.regionalFactorRange",
  ]) {
    assert.ok(errors.includes(t(key)), key);
  }
  assert.ok(errors.includes(t("errors.over50Consistency", { row: 1 })));
  assert.ok(errors.some((message) => message.includes("unsupported")));
});

test("validateInput: rejects finite inputs that would overflow rounded model calculations", () => {
  setLanguage("ja");
  const cases = [
    {
      mutate: (data) => {
        data.layers[0].thickness = "1e308";
      },
      field: "layer_thickness[1]",
    },
    {
      mutate: (data) => {
        data.layers[0].unit_weight = "1e308";
      },
      field: "unit_weight_times_thickness[1]",
    },
    {
      mutate: (data) => {
        data.nValues[0].n = "1e308";
      },
      field: "n_value[1]",
    },
    {
      mutate: (data) => {
        data.nValues[0].depth = "1e308";
      },
      field: "n_value_depth[1]",
    },
    {
      mutate: (data) => {
        data.project.nThreshold = 1e308;
      },
      field: "n_threshold",
    },
  ];

  cases.forEach(({ mutate, field }) => {
    const data = makeValidData();
    mutate(data);
    assert.ok(
      validateInput(data).errors.includes(t("errors.numericOverflow", { field })),
      `${field} should be rejected before model construction`
    );
  });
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

test("splitLayersByGroundwater: sub-resolution boundary offsets never create zero-thickness layers", () => {
  const layer = makeBaseLayer("L1", 0, 0.01);

  for (const groundwaterLevel of [0.0001, 0.0099]) {
    const result = splitLayersByGroundwater([layer], groundwaterLevel);
    assert.equal(result.length, 1);
    assert.equal(result[0].thickness, 0.01);
    assert.ok(result[0].bottom_depth_m > result[0].top_depth_m);
  }

  const resolvedSplit = splitLayersByGroundwater([layer], 0.001);
  assert.deepEqual(
    resolvedSplit.map((segment) => segment.thickness),
    [0.001, 0.009]
  );
  assert.ok(resolvedSplit.every((segment) => segment.thickness > 0));
});

test("buildModel: stored thickness matches resolved depth boundaries", () => {
  const data = {
    project: makeProject({ groundwaterLevel: 1 }),
    layers: [makeLayerRow({ thickness: "0.0104" })],
    nValues: [makeNValueRow({ depth: "0.005", n: "8" })],
  };
  const modeled = buildModel(normalizeData(data));
  const [layer] = modeled.layers;
  assert.equal(layer.thickness, layer.bottom_depth_m - layer.top_depth_m);
  assert.equal(layer.thickness, 0.01);
});

test("buildModel and outputs: one resolved groundwater level drives splits, stress metadata, and export", () => {
  const data = {
    project: makeProject({
      calculationMethod: "PreliminaryScreeningOnly",
      groundwaterLevel: 0.0006,
    }),
    layers: [makeLayerRow({ thickness: "0.01" })],
    nValues: [makeNValueRow({ depth: "0.005", n: "8" })],
  };
  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  assert.equal(modeled.modeledGroundwaterLevel, 0.001);
  assert.equal(modeled.layers[0].bottom_depth_m, 0.001);
  assert.equal(modeled.layers[1].top_depth_m, 0.001);

  const result = buildOutputs(normalized, modeled, validateInput(data).warnings);
  const parsed = JSON.parse(result.jsonText);
  assert.equal(result.meta.groundwaterLevelUsed, 0.001);
  assert.equal(parsed.project.groundwater_level_m, 0.0006);
  assert.equal(parsed.project.groundwater_level_used_m, 0.001);
  assert.equal(parsed.model.groundwater_level_used_m, 0.001);
});

test("buildModel: a layer crossing GL-20m is split so only the upper segment is in scope", () => {
  const data = {
    project: makeProject({ groundwaterLevel: 0 }),
    layers: [
      makeLayerRow({
        layer_id: "L1",
        thickness: "25",
        fc: "10",
        ip: "5",
        d50: "0.3",
        d10: "0.05",
      }),
    ],
    nValues: [
      makeNValueRow({ depth: "10", n: "8" }),
      makeNValueRow({ depth: "22", n: "8" }),
    ],
  };
  const modeled = buildModel(normalizeData(data));
  assert.deepEqual(
    modeled.layers.map((layer) => [layer.top_depth_m, layer.bottom_depth_m]),
    [
      [0, 20],
      [20, 25],
    ]
  );
  assert.equal(modeled.layers[0].liquefaction_screening.is_candidate, true);
  assert.equal(modeled.layers[1].liquefaction_screening.is_candidate, false);
  assert.ok(modeled.layers.every((layer) => layer.split_reasons.includes("screening_depth")));
});

test("layer splitting: generated segment IDs remain unique when input IDs resemble suffixes", () => {
  const layers = [
    makeBaseLayer("L1", 0, 25),
    makeBaseLayer("L1s1", 25, 26),
  ];
  const depthSplit = splitLayersAtScreeningDepth(layers);
  const groundwaterSplit = splitLayersByGroundwater(depthSplit, 10);
  const ids = groundwaterSplit.map((layer) => layer.layer_id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes("L1s1"));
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

test("assignNValues: ambiguous boundary N-value is traced in both layers but excluded from statistics", () => {
  const layers = [makeBaseLayer("L1", 0, 2), makeBaseLayer("L2", 2, 6)];
  const nValues = [{ depth: 2.0, n: 10, special: "", note: "" }];
  const [l1, l2] = assignNValues(layers, nValues);

  // Lower boundary of L1
  assert.equal(l1.n_values.length, 1);
  assert.equal(l1.n_values[0].used_in_statistics, false);
  assert.equal(l1.n_statistics.representative, null);
  assert.equal(l1.n_statistics.excluded_count, 1);
  assert.ok(l1.notes.some((note) => note.key === "notes.nBoundary" && note.params.depth === 2));

  // Upper boundary of L2 (top !== 0)
  assert.equal(l2.n_values.length, 1);
  assert.equal(l2.n_values[0].used_in_statistics, false);
  assert.equal(l2.n_statistics.representative, null);
  assert.equal(l2.n_statistics.excluded_count, 1);
  assert.ok(l2.notes.some((note) => note.key === "notes.nBoundary" && note.params.depth === 2));
});

test("assignNValues: surface and final-bottom values are used when they have one layer match", () => {
  const layers = [makeBaseLayer("L1", 0, 2), makeBaseLayer("L2", 2, 6)];
  const [l1, l2] = assignNValues(layers, [
    { depth: 0, n: 5, special: "", note: "" },
    { depth: 6, n: 7, special: "", note: "" },
  ]);
  assert.equal(l1.n_values[0].assignment_status, "single_boundary_used");
  assert.equal(l1.n_statistics.representative, 5);
  assert.equal(l2.n_values[0].assignment_status, "single_boundary_used");
  assert.equal(l2.n_statistics.representative, 7);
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

test("buildModel: N depths use the same 1 mm resolution as layer boundaries", () => {
  const data = {
    project: makeProject({ groundwaterLevel: 0 }),
    layers: [
      makeLayerRow({ layer_id: "L1", thickness: "1" }),
      makeLayerRow({ layer_id: "L2", thickness: "1" }),
    ],
    nValues: [makeNValueRow({ depth: "1.0004", n: "10" })],
  };
  assert.deepEqual(validateInput(data).errors, []);
  const normalized = normalizeData(data);
  assert.equal(normalized.nValues[0].input_depth_m, 1.0004);
  assert.equal(normalized.nValues[0].resolved_depth_m, 1);
  const modeled = buildModel(normalized);
  const traces = modeled.layers.flatMap((layer) => layer.n_values);
  assert.equal(traces.length, 2);
  assert.ok(traces.every((entry) => entry.assignment_status === "boundary_excluded"));
  assert.ok(traces.every((entry) => entry.used_in_statistics === false));
});

test("buildModel: censored and refusal N-values remain traceable but are excluded from statistics", () => {
  const data = {
    project: makeProject({ groundwaterLevel: 0 }),
    layers: [makeLayerRow({ thickness: "2", fc: "10", ip: "5", d50: "0.3", d10: "0.1" })],
    nValues: [
      makeNValueRow({ depth: "0.5", n: "51", special: "over_50" }),
      makeNValueRow({ depth: "1.5", n: "12", special: "penetration_refusal" }),
    ],
  };
  assert.deepEqual(validateInput(data).errors, []);
  const modeled = buildModel(normalizeData(data));
  const [layer] = modeled.layers;
  assert.equal(layer.n_statistics.representative, null);
  assert.equal(layer.n_statistics.excluded_source_count, 2);
  assert.equal(layer.liquefaction_screening.status, "review");
  assert.deepEqual(
    layer.n_values.map((entry) => entry.assignment_status),
    ["over_50_excluded", "penetration_refusal_excluded"]
  );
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

test("calculateStress: negative effective stress is retained and forces engineer review", () => {
  const layer = makeScreenLayer({
    top_depth_m: 0,
    bottom_depth_m: 2,
    center_depth_m: 1,
    unit_weight: 9,
    saturation: "saturated",
  });
  const [stressed] = calculateStress([layer], 0);
  assert.equal(round(stressed.raw_effective_overburden_kn_m2, 2), -0.81);
  assert.equal(stressed.effective_overburden_kn_m2, -0.81);
  assert.equal(stressed.negative_effective_stress, true);
  assert.ok(stressed.notes.some((note) => note.key === "notes.negativeEffectiveStress"));

  const [screened] = screenLayers([stressed], makeProject());
  assert.equal(screened.needs_engineer_review, true);
  assert.equal(screened.liquefaction_screening.status, "review");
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

test("screenLayers: missing N-value requires review and remains a global missing item", () => {
  const project = makeProject({ nThreshold: 20 });
  const layer = makeScreenLayer({
    notes: [{ key: "notes.nMissing" }],
    n_statistics: { count: 0, average: null, minimum: null, representative: null },
  });
  const [screened] = screenLayers([layer], project);
  assert.equal(screened.liquefaction_screening.is_candidate, true);
  assert.equal(screened.liquefaction_screening.status, "review");
  assert.ok(screened.liquefaction_screening.missing_items.includes("n_values"));
  assert.ok(collectGlobalMissingItems([screened], project).includes("n_values"));
});

test("normalizeSoil: mixed or rock/non-sand descriptions require review", () => {
  for (const soilName of ["砂質粘土", "clayey sand", "砂岩", "sandstone", "non-sand soil"]) {
    const result = normalizeSoil(soilName);
    assert.equal(result.normalized, "unknown", soilName);
    assert.equal(result.candidate, false, soilName);
    assert.equal(result.review, true, soilName);
  }
});

test("outputs: boundary N-values remain traceable and produce an explicit exclusion warning", () => {
  setLanguage("ja");
  const data = {
    project: makeProject({
      calculationMethod: "PreliminaryScreeningOnly",
      groundwaterLevel: 0,
    }),
    layers: [
      makeLayerRow({ layer_id: "L1", thickness: "2" }),
      makeLayerRow({ layer_id: "L2", thickness: "2" }),
    ],
    nValues: [makeNValueRow({ depth: "2", n: "10" })],
  };
  const validation = validateInput(data);
  assert.deepEqual(validation.errors, []);
  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  const result = buildOutputs(normalized, modeled, validation.warnings);
  const parsed = JSON.parse(result.jsonText);

  assert.ok(result.warnings.includes(t("warnings.nBoundaryExcluded")));
  const tracedValues = parsed.model.layers.flatMap((layer) => layer.n_values);
  assert.equal(tracedValues.length, 2);
  assert.ok(tracedValues.every((entry) => entry.used_in_statistics === false));
  assert.ok(tracedValues.every((entry) => entry.assignment_status === "boundary_excluded"));
});

test("outputs: unassigned N-values remain auditable in JSON and CSV", () => {
  setLanguage("ja");
  const data = {
    project: makeProject({ calculationMethod: "PreliminaryScreeningOnly" }),
    layers: [makeLayerRow({ thickness: "2" })],
    nValues: [
      makeNValueRow({ depth: "1", n: "8" }),
      makeNValueRow({ depth: "3.0004", n: "12", note: "outside model" }),
    ],
  };
  const validation = validateInput(data);
  assert.deepEqual(validation.errors, []);
  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  const result = buildOutputs(normalized, modeled, validation.warnings);
  const parsed = JSON.parse(result.jsonText);
  const assignment = parsed.model.n_value_assignment;

  assert.equal(parsed.input_snapshot.n_values.length, 2);
  assert.equal(assignment.audit.input_count, 2);
  assert.equal(assignment.audit.assigned_source_count, 1);
  assert.equal(assignment.audit.unassigned_source_count, 1);
  assert.equal(assignment.unassigned_n_values.length, 1);
  assert.equal(assignment.unassigned_n_values[0].source_id, "N2");
  assert.equal(assignment.unassigned_n_values[0].input_depth_m, 3.0004);
  assert.equal(assignment.unassigned_n_values[0].resolved_depth_m, 3);
  assert.equal(assignment.unassigned_n_values[0].note, "outside model");
  assert.ok(result.warnings.includes(t("warnings.unassignedNValues", { count: 1 })));
  assert.ok(result.csvText.includes('"unassigned_n_value"'));
  assert.ok(result.csvText.includes('"outside_model_depth"'));
  assert.ok(result.csvText.split("\n")[0].includes('"n_note"'));
  assert.ok(result.csvText.includes('"outside model"'));
});

test("outputs: special and boundary warnings count assigned and unassigned source records", () => {
  setLanguage("ja");
  const data = {
    project: makeProject({ calculationMethod: "PreliminaryScreeningOnly", groundwaterLevel: 0 }),
    layers: [
      makeLayerRow({ layer_id: "L1", thickness: "2" }),
      makeLayerRow({ layer_id: "L2", thickness: "2" }),
    ],
    nValues: [
      makeNValueRow({ depth: "2", n: "51", special: "over_50" }),
      makeNValueRow({ depth: "5", n: "60", special: "over_50" }),
    ],
  };
  const validation = validateInput(data);
  assert.deepEqual(validation.errors, []);
  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  const result = buildOutputs(normalized, modeled, validation.warnings);
  const parsed = JSON.parse(result.jsonText);

  assert.ok(result.warnings.includes(t("warnings.nBoundaryExcluded")));
  assert.ok(result.warnings.includes(t("warnings.specialNExcluded", { count: 2 })));
  assert.equal(parsed.model.n_value_assignment.unassigned_n_values.length, 1);
  const localizedNotes = parsed.model.layers.flatMap((layer) => layer.notes);
  assert.ok(localizedNotes.some((note) => note.includes(t("special.over50"))));
  assert.ok(localizedNotes.every((note) => !note.includes("（over_50）")));
});

test("outputs: no missing checklist items does not ask to add inputs", () => {
  setLanguage("ja");
  const data = {
    project: makeProject({ calculationMethod: "PreliminaryScreeningOnly", groundwaterLevel: 0 }),
    layers: [
      makeLayerRow({ fc: "10", ip: "5", d50: "0.3", d10: "0.1", thickness: "2" }),
    ],
    nValues: [makeNValueRow({ depth: "1", n: "8" })],
  };
  const validation = validateInput(data);
  assert.deepEqual(validation.errors, []);
  const normalized = normalizeData(data);
  const modeled = buildModel(normalized);
  const result = buildOutputs(normalized, modeled, validation.warnings);
  assert.ok(result.aiResponse.includes(t("messages.aiMissingSatisfied")));
  assert.ok(!result.aiResponse.includes(t("messages.aiAskInput")));
  assert.ok(!result.aiResponse.includes(t("messages.aiAskChoice")));
});

// ---------------------------------------------------------------------------
// model.js: isEarthquakeCaseReady
// ---------------------------------------------------------------------------
test("isEarthquakeCaseReady: requires a positive intensity input", () => {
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
  assert.equal(isEarthquakeCaseReady({ magnitude: 7.3 }), false);
  assert.equal(isEarthquakeCaseReady({ regionalFactor: 1.0 }), false);
  assert.equal(isEarthquakeCaseReady({ groundType: "第二種地盤" }), false);
  assert.equal(isEarthquakeCaseReady({ designHorizontalCoefficient: 0.2 }), true);
  assert.equal(isEarthquakeCaseReady({ maxAcceleration: 250 }), true);
  assert.equal(isEarthquakeCaseReady({ maxAcceleration: 0 }), false);
  assert.equal(isEarthquakeCaseReady({ maxAcceleration: 0.2 }), false);
  assert.equal(isEarthquakeCaseReady({ maxAcceleration: 2001 }), false);
  assert.equal(isEarthquakeCaseReady({ designHorizontalCoefficient: 1.01 }), false);
  assert.equal(isEarthquakeCaseReady({ max_acceleration_gal: 250 }), true);
  assert.equal(
    isEarthquakeCaseReady({ maxAcceleration: 0, max_acceleration_gal: 250 }),
    true
  );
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
    assert.equal(parsed.schema_version, OUTPUT_SCHEMA_VERSION);
    assert.equal(parsed.scope.mode, "preliminary_screening_only");
    assert.equal(parsed.scope.formal_liquefaction_evaluation_performed, false);
    assert.ok(Array.isArray(parsed.assumptions));
    assert.equal(typeof parsed.project, "object");
    assert.equal(typeof parsed.input_snapshot, "object");
    assert.equal(parsed.input_snapshot.n_values.length, nValues.length);
    assert.equal(typeof parsed.model, "object");
    assert.ok(Array.isArray(parsed.model.layers));
    assert.ok(parsed.model.layers.length > 0);
    assert.equal(parsed.project.language, lang);
    assert.equal(parsed.project.project_note, sample.projectNote);
    assert.equal(parsed.input_snapshot.project.assumption_note, sample.assumptionNote);
    assert.equal(parsed.project.units.grain_size, "mm");
    assert.equal(parsed.project.units.stress, "kN/m2");
    assert.equal(parsed.model.type, "1D_geotechnical_liquefaction_model");
    assert.equal(parsed.model.n_value_assignment.audit.input_count, nValues.length);
    // Sample groundwater 2.3m sits inside L2 (1.2-5.0m) -> split expected
    assert.ok(parsed.model.layers.some((layer) => layer.layer_id === "L2a"));
    assert.ok(parsed.model.layers.some((layer) => layer.layer_id === "L2b"));
    assert.ok(parsed.model.layers.some((layer) => layer.geological_age));
    assert.ok(parsed.model.layers.every((layer) => Object.hasOwn(layer, "fc_percent")));
    assert.ok(parsed.model.layers.every((layer) => Object.hasOwn(layer, "d50_mm")));
    assert.ok(parsed.model.layers.every((layer) => !Object.hasOwn(layer, "d50")));
    assert.ok(
      parsed.model.layers.every((layer) =>
        Number.isFinite(layer.raw_effective_overburden_kn_m2)
      )
    );
    assert.ok(parsed.model.layers.every((layer) => layer.negative_effective_stress === false));
    assert.ok(
      parsed.warnings.includes(
        t("warnings.calculationMethodNotApplied", { method: sample.calculationMethod })
      )
    );

    // csvText: header column count matches every data row
    const csvLines = result.csvText.split("\n");
    assert.ok(csvLines.length >= 2);
    const headerColumns = csvColumnCount(csvLines[0]);
    assert.ok(headerColumns > 0);
    assert.ok(csvLines[0].includes('"center_depth_m"'));
    assert.ok(csvLines[0].includes('"pore_pressure_kn_m2"'));
    assert.ok(csvLines[0].includes('"geological_age"'));
    assert.ok(csvLines[0].includes('"fc_percent"'));
    assert.ok(csvLines[0].includes('"d50_mm"'));
    assert.ok(csvLines[0].includes('"schema_version"'));
    assert.ok(csvLines[0].includes('"raw_effective_overburden_kn_m2"'));
    assert.ok(csvLines[0].includes('"negative_effective_stress"'));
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
