import { getLanguage } from "./i18n.js";

export function getSampleData() {
  if (getLanguage() === "en") {
    return {
      projectName: "liquefaction_model_project",
      siteName: "Coastal reclaimed ground sample",
      boreholeId: "BH-1",
      groundElevation: 12.35,
      projectNote:
        "Illustrative sample with practical values for preliminary liquefaction model preparation.",
      groundwaterLevel: 2.3,
      waterLevelBasis: "borehole water level observed in spring season",
      observationDate: "2026-03-18",
      seasonalConsideration: "considered",
      calculationMethod: "RoadBridge_2017",
      nThreshold: 20,
      designHorizontalCoefficient: 0.2,
      maxAcceleration: 250,
      magnitude: 7.3,
      regionalFactor: 1.0,
      groundType: "Type II ground",
      assumptionNote:
        "Layer boundaries are interpreted from a representative boring log for demonstration purposes.",
      layers: [
        {
          layer_id: "L1",
          soil_name: "fill",
          thickness: 1.2,
          unit_weight: 18.0,
          fc: 32,
          ip: 16,
          d50: 0.16,
          d10: 0.02,
          geological_age: "artificial",
          note: "surface fill with fines",
        },
        {
          layer_id: "L2",
          soil_name: "silty sand",
          thickness: 3.8,
          unit_weight: 18.6,
          fc: 18,
          ip: 8,
          d50: 0.22,
          d10: 0.06,
          geological_age: "alluvial",
          note: "expected to be split by groundwater level",
        },
        {
          layer_id: "L3",
          soil_name: "sand",
          thickness: 4.5,
          unit_weight: 18.9,
          fc: 8,
          ip: 4,
          d50: 0.34,
          d10: 0.11,
          geological_age: "alluvial",
          note: "main liquefaction screening layer",
        },
        {
          layer_id: "L4",
          soil_name: "gravelly sand",
          thickness: 5.0,
          unit_weight: 20.5,
          fc: 4,
          ip: 2,
          d50: 5.0,
          d10: 0.6,
          geological_age: "Pleistocene",
          note: "dense bearing stratum treated as engineering bedrock equivalent",
        },
      ],
      nValues: [
        { depth: 1.0, n: 4, special: "", note: "fill layer" },
        { depth: 2.0, n: 7, special: "", note: "near groundwater level" },
        { depth: 4.0, n: 10, special: "", note: "silty sand" },
        { depth: 7.0, n: 14, special: "", note: "sand layer" },
        { depth: 9.5, n: 18, special: "", note: "sand layer" },
        {
          depth: 13.5,
          n: 60,
          special: "over_50",
          note: "engineering bedrock equivalent, N-value over 50",
        },
      ],
    };
  }

  return {
    projectName: "liquefaction_model_project",
    siteName: "臨海埋立地の地盤モデルサンプル",
    boreholeId: "BH-1",
    groundElevation: 12.35,
    projectNote:
      "液状化解析用モデル作成のサンプル。任意項目も含めて実務上妥当な値を入力しています。",
    groundwaterLevel: 2.3,
    waterLevelBasis: "春季観測時の孔内水位",
    observationDate: "2026-03-18",
    seasonalConsideration: "considered",
    calculationMethod: "RoadBridge_2017",
    nThreshold: 20,
    designHorizontalCoefficient: 0.2,
    maxAcceleration: 250,
    magnitude: 7.3,
    regionalFactor: 1.0,
    groundType: "第二種地盤",
    assumptionNote:
      "層境界は代表ボーリング柱状図の読取り値をもとに整理したサンプル入力です。",
    layers: [
      {
        layer_id: "L1",
        soil_name: "埋土",
        thickness: 1.2,
        unit_weight: 18.0,
        fc: 32,
        ip: 16,
        d50: 0.16,
        d10: 0.02,
        geological_age: "人工",
        note: "細粒分を含む表層造成土",
      },
      {
        layer_id: "L2",
        soil_name: "シルト質砂",
        thickness: 3.8,
        unit_weight: 18.6,
        fc: 18,
        ip: 8,
        d50: 0.22,
        d10: 0.06,
        geological_age: "沖積",
        note: "地下水位で分割される想定層",
      },
      {
        layer_id: "L3",
        soil_name: "砂",
        thickness: 4.5,
        unit_weight: 18.9,
        fc: 8,
        ip: 4,
        d50: 0.34,
        d10: 0.11,
        geological_age: "沖積",
        note: "主要な液状化判定候補層",
      },
      {
        layer_id: "L4",
        soil_name: "砂礫",
        thickness: 5.0,
        unit_weight: 20.5,
        fc: 4,
        ip: 2,
        d50: 5.0,
        d10: 0.6,
        geological_age: "洪積",
        note: "高密度層。工学的基盤相当として扱う想定",
      },
    ],
    nValues: [
      { depth: 1.0, n: 4, special: "", note: "埋土層" },
      { depth: 2.0, n: 7, special: "", note: "地下水位付近" },
      { depth: 4.0, n: 10, special: "", note: "シルト質砂層" },
      { depth: 7.0, n: 14, special: "", note: "砂層" },
      { depth: 9.5, n: 18, special: "", note: "砂層下部" },
      {
        depth: 13.5,
        n: 60,
        special: "over_50",
        note: "工学的基盤相当として50超を設定",
      },
    ],
  };
}

export function sampleSoil(kind) {
  if (getLanguage() === "en") {
    return kind;
  }
  if (kind === "sand") {
    return "砂";
  }
  return kind;
}
