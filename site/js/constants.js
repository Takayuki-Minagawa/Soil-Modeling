export const DRAFT_KEY = "liquefaction-model-studio-draft-v2";
export const PREF_KEY = "liquefaction-model-studio-preferences-v2";
export const WATER_UNIT_WEIGHT = 9.81;
export const DEFAULT_N_THRESHOLD = 20;
export const SCREENING_DEPTH_M = 20;
export const MIN_LAYER_THICKNESS_M = 0.01;
export const MODEL_DEPTH_DECIMALS = 3;
export const MODEL_DEPTH_RESOLUTION_M = 10 ** -MODEL_DEPTH_DECIMALS;
export const MODEL_CENTER_DEPTH_DECIMALS = MODEL_DEPTH_DECIMALS + 1;
export const PRELIMINARY_SCREENING_METHOD = "PreliminaryScreeningOnly";
export const OUTPUT_SCHEMA_VERSION = "1.3.0";

export const N_VALUE_SPECIAL_TYPES = Object.freeze({
  NORMAL: "",
  BOUNDARY_VALUE: "boundary_value",
  OVER_50: "over_50",
  PENETRATION_REFUSAL: "penetration_refusal",
});

export const ALLOWED_N_VALUE_SPECIAL_TYPES = Object.freeze(
  Object.values(N_VALUE_SPECIAL_TYPES)
);

export const N_VALUE_SPECIAL_I18N_KEYS = Object.freeze({
  [N_VALUE_SPECIAL_TYPES.BOUNDARY_VALUE]: "special.boundaryValue",
  [N_VALUE_SPECIAL_TYPES.OVER_50]: "special.over50",
  [N_VALUE_SPECIAL_TYPES.PENETRATION_REFUSAL]: "special.penetrationRefusal",
});

export const OUTPUT_UNITS = Object.freeze({
  depth: "m",
  thickness: "m",
  unit_weight: "kN/m3",
  stress: "kN/m2",
  grain_size: "mm",
  percentage: "%",
  acceleration: "gal",
});

export const N_VALUE_EXCLUSION_REASONS = Object.freeze({
  GEOMETRIC_BOUNDARY: "geometric_boundary",
  DECLARED_BOUNDARY_VALUE: "declared_boundary_value",
  CENSORED_OVER_50: "censored_over_50",
  PENETRATION_REFUSAL: "penetration_refusal",
  INVALID_SPECIAL_TYPE: "invalid_special_type",
  INVALID_DEPTH: "invalid_depth",
  INVALID_N_VALUE: "invalid_n_value",
  OUTSIDE_MODEL_DEPTH: "outside_model_depth",
});

export const EARTHQUAKE_INPUT_RANGES = Object.freeze({
  designHorizontalCoefficient: Object.freeze({ min: 0.01, max: 1 }),
  maxAccelerationGal: Object.freeze({ min: 1, max: 2000 }),
  magnitude: Object.freeze({ min: 0.1, max: 10 }),
  regionalFactor: Object.freeze({ min: 0.01, max: 2 }),
});

export const SPLIT_REASONS = Object.freeze({
  GROUNDWATER: "groundwater",
  SCREENING_DEPTH: "screening_depth",
});

export const NON_SOIL_SAND_PATTERN = /砂岩|sand[\s-]*stone|non[\s-]*sand/i;

export const SOIL_RULES = [
  { pattern: /細砂|fine sand/i, normalized: "fine_sand", candidate: true },
  { pattern: /中砂|medium sand/i, normalized: "medium_sand", candidate: true },
  { pattern: /シルト質砂|silty sand/i, normalized: "silty_sand", candidate: true },
  { pattern: /砂質シルト|sandy silt/i, normalized: "sandy_silt", candidate: false, review: true },
  { pattern: /砂礫|gravelly sand|gravel/i, normalized: "gravelly_sand", candidate: true },
  { pattern: /砂|sand/i, normalized: "sand", candidate: true },
  { pattern: /シルト|silt/i, normalized: "silt", candidate: false, review: true },
  { pattern: /粘土|clay/i, normalized: "clay", candidate: false, review: true },
  { pattern: /埋土|fill/i, normalized: "fill", candidate: true, review: true },
  { pattern: /盛土|embankment/i, normalized: "embankment_fill", candidate: true, review: true },
  { pattern: /有機質土|organic/i, normalized: "organic_soil", candidate: false, review: true },
  { pattern: /腐植土|humic/i, normalized: "humic_soil", candidate: false, review: true },
];

export const SOIL_COLORS = {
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
