export const DRAFT_KEY = "liquefaction-model-studio-draft-v2";
export const PREF_KEY = "liquefaction-model-studio-preferences-v2";
export const WATER_UNIT_WEIGHT = 9.81;
export const DEFAULT_N_THRESHOLD = 20;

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
