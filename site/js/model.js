import { WATER_UNIT_WEIGHT, SOIL_RULES } from "./constants.js";
import { t } from "./i18n.js";
import {
  parseOptionalNumber,
  round,
  average,
  nearlyEqual,
  containsSandAndClay,
} from "./utils.js";

export function validateInput(data) {
  const errors = [];
  const warnings = [];

  if (!Number.isFinite(data.project.groundwaterLevel)) {
    errors.push(t("errors.groundwaterRequired"));
  }
  if (data.layers.length === 0) {
    errors.push(t("errors.atLeastOneLayer"));
  }
  if (data.nValues.length === 0) {
    errors.push(t("errors.atLeastOneNValue"));
  }

  data.layers.forEach((layer, index) => {
    const row = index + 1;
    const thickness = parseOptionalNumber(layer.thickness);
    const unitWeight = parseOptionalNumber(layer.unit_weight);
    if (!layer.layer_id) {
      errors.push(t("errors.layerIdRequired", { row }));
    }
    if (!layer.soil_name) {
      errors.push(t("errors.soilRequired", { row }));
    }
    if (!Number.isFinite(thickness) || thickness <= 0) {
      errors.push(t("errors.thicknessPositive", { row }));
    }
    if (!Number.isFinite(unitWeight)) {
      errors.push(t("errors.unitWeightRequired", { row }));
    } else if (unitWeight < 5 || unitWeight > 30) {
      warnings.push(t("warnings.unitWeightRange", { row, value: unitWeight }));
    }
    if (containsSandAndClay(layer.soil_name)) {
      warnings.push(t("warnings.mixedSoil", { row, soil: layer.soil_name }));
    }
  });

  data.nValues.forEach((entry, index) => {
    const row = index + 1;
    const depth = parseOptionalNumber(entry.depth);
    const n = parseOptionalNumber(entry.n);
    if (!Number.isFinite(depth) || depth < 0) {
      errors.push(t("errors.nDepthRequired", { row }));
    }
    if (!Number.isFinite(n)) {
      errors.push(t("errors.nRequired", { row }));
    } else if (n < 0) {
      errors.push(t("errors.nNegative", { row }));
    } else if (
      n > 50 &&
      entry.special !== "over_50" &&
      entry.special !== "penetration_refusal"
    ) {
      warnings.push(t("warnings.nOver50", { row, value: n }));
    }
  });

  const totalThickness = data.layers.reduce(
    (sum, layer) => sum + (parseOptionalNumber(layer.thickness) || 0),
    0
  );
  const maxNDepth = data.nValues.reduce(
    (max, entry) => Math.max(max, parseOptionalNumber(entry.depth) || 0),
    0
  );

  if (Number.isFinite(data.project.groundwaterLevel) && data.project.groundwaterLevel < 0) {
    warnings.push(t("warnings.groundwaterAbove"));
  }
  if (Number.isFinite(data.project.groundwaterLevel) && data.project.groundwaterLevel === 0) {
    warnings.push(t("warnings.groundwaterAtSurface"));
  }
  if (Number.isFinite(data.project.groundwaterLevel) && data.project.groundwaterLevel > totalThickness) {
    warnings.push(t("warnings.groundwaterTooDeep"));
  }
  if (maxNDepth > totalThickness) {
    warnings.push(t("warnings.insufficientLayerDepth"));
  }
  if (!isEarthquakeCaseReady(data.project)) {
    warnings.push(t("warnings.earthquakeMissing"));
  }

  return { errors, warnings };
}

export function normalizeData(data) {
  return {
    project: { ...data.project },
    layers: data.layers.map((layer, index) => {
      const soil = normalizeSoil(layer.soil_name);
      return {
        layer_id: layer.layer_id || `L${index + 1}`,
        soil_name: layer.soil_name,
        normalized_soil: soil.normalized,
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
    }),
    nValues: data.nValues
      .map((entry) => ({
        depth: parseOptionalNumber(entry.depth),
        n: parseOptionalNumber(entry.n),
        special: entry.special,
        note: entry.note,
      }))
      .sort((a, b) => a.depth - b.depth),
  };
}

export function normalizeSoil(soilName) {
  const match = SOIL_RULES.find((rule) => rule.pattern.test(soilName));
  if (match) {
    return match;
  }
  return { normalized: "unknown", candidate: false, review: true };
}

export function buildModel(data) {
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
      saturation: "unsaturated",
    });
    currentDepth = bottom;
  });

  const splitLayers = splitLayersByGroundwater(baseLayers, data.project.groundwaterLevel);
  const layersWithNValues = assignNValues(splitLayers, data.nValues);
  const layersWithStress = calculateStress(layersWithNValues, data.project.groundwaterLevel);
  return {
    layers: screenLayers(layersWithStress, data.project),
    maxDepth: round(currentDepth),
  };
}

export function splitLayersByGroundwater(layers, groundwaterLevel) {
  if (!Number.isFinite(groundwaterLevel) || groundwaterLevel <= 0) {
    return layers.map((layer) => ({
      ...layer,
      saturation: "saturated",
    }));
  }

  return layers.flatMap((layer) => {
    if (groundwaterLevel <= layer.top_depth_m || groundwaterLevel >= layer.bottom_depth_m) {
      return [
        {
          ...layer,
          saturation: groundwaterLevel <= layer.top_depth_m ? "saturated" : "unsaturated",
        },
      ];
    }

    const common = { ...layer, is_split: true };
    return [
      {
        ...common,
        layer_id: `${layer.layer_id}a`,
        top_depth_m: layer.top_depth_m,
        bottom_depth_m: round(groundwaterLevel),
        center_depth_m: round((layer.top_depth_m + groundwaterLevel) / 2),
        thickness: round(groundwaterLevel - layer.top_depth_m),
        saturation: "unsaturated",
      },
      {
        ...common,
        layer_id: `${layer.layer_id}b`,
        top_depth_m: round(groundwaterLevel),
        bottom_depth_m: layer.bottom_depth_m,
        center_depth_m: round((groundwaterLevel + layer.bottom_depth_m) / 2),
        thickness: round(layer.bottom_depth_m - groundwaterLevel),
        saturation: "saturated",
      },
    ];
  });
}

export function assignNValues(layers, nValues) {
  return layers.map((layer) => {
    const assigned = [];
    const noteObjects = [];

    nValues.forEach((entry) => {
      const onUpperBoundary = nearlyEqual(entry.depth, layer.top_depth_m) && layer.top_depth_m !== 0;
      const inLayer = entry.depth > layer.top_depth_m && entry.depth < layer.bottom_depth_m;
      const onLowerBoundary = nearlyEqual(entry.depth, layer.bottom_depth_m);

      if (inLayer || onUpperBoundary || onLowerBoundary) {
        assigned.push(entry);
        if (onUpperBoundary || onLowerBoundary || entry.special === "boundary_value") {
          noteObjects.push({ key: "notes.nBoundary", params: { depth: round(entry.depth, 2) } });
        }
      }
    });

    const nValuesOnly = assigned.map((entry) => entry.n).filter(Number.isFinite);
    if (nValuesOnly.length === 0) {
      noteObjects.push({ key: "notes.nMissing" });
    }

    return {
      ...layer,
      n_values: assigned,
      notes: noteObjects,
      n_statistics: {
        count: assigned.length,
        average: nValuesOnly.length > 0 ? round(average(nValuesOnly), 2) : null,
        minimum: nValuesOnly.length > 0 ? Math.min(...nValuesOnly) : null,
        representative: nValuesOnly.length > 0 ? Math.min(...nValuesOnly) : null,
      },
    };
  });
}

export function calculateStress(layers, groundwaterLevel) {
  let cumulativeStressAtTop = 0;
  return layers.map((layer) => {
    const thickness = layer.bottom_depth_m - layer.top_depth_m;
    const stressAtCenter = cumulativeStressAtTop + layer.unit_weight * (thickness / 2);
    const waterDepth = Math.max(0, layer.center_depth_m - groundwaterLevel);
    const porePressure = layer.saturation === "saturated" ? WATER_UNIT_WEIGHT * waterDepth : 0;
    const effectiveStress = Math.max(stressAtCenter - porePressure, 0);
    const totalAtBottom = cumulativeStressAtTop + layer.unit_weight * thickness;
    cumulativeStressAtTop = totalAtBottom;

    return {
      ...layer,
      total_overburden_kn_m2: round(stressAtCenter, 2),
      effective_overburden_kn_m2: round(effectiveStress, 2),
      pore_pressure_kn_m2: round(porePressure, 2),
    };
  });
}

export function screenLayers(layers, project) {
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

    let status = "outside";
    if (isCandidate) {
      status = missingItems.filter((item) => item !== "n_values").length > 0 ? "candidate" : "possible";
    } else if (needsEngineerReview) {
      status = "review";
    }

    return {
      ...layer,
      needs_engineer_review: needsEngineerReview,
      liquefaction_screening: {
        is_candidate: isCandidate,
        status,
        missing_items: missingItems,
        reasons: buildLayerReasons(layer, isCandidate, withinDepth, saturated, nQualified),
      },
    };
  });
}

export function buildLayerReasons(layer, isCandidate, withinDepth, saturated, nQualified) {
  const reasons = [];
  if (isCandidate) {
    reasons.push({ key: "reasons.belowWater" });
    reasons.push({ key: "reasons.candidateSoil" });
    reasons.push({ key: "reasons.withinDepth" });
    if (nQualified) {
      reasons.push({ key: "reasons.nThreshold" });
    } else if (!Number.isFinite(layer.n_statistics.representative)) {
      reasons.push({ key: "reasons.nMissingConservative" });
    }
  } else {
    if (!withinDepth) {
      reasons.push({ key: "reasons.tooDeep" });
    }
    if (!saturated) {
      reasons.push({ key: "reasons.aboveWater" });
    }
    if (!layer.is_candidate_soil) {
      reasons.push({ key: "reasons.nonCandidateSoil" });
    }
    if (Number.isFinite(layer.n_statistics.representative) && !nQualified) {
      reasons.push({ key: "reasons.nTooHigh" });
    }
  }
  return reasons;
}

export function collectGlobalMissingItems(layers, project) {
  const missing = new Set();
  layers.forEach((layer) => {
    const perLayerMissing = layer.liquefaction_screening?.missing_items || layer.missing_items || [];
    perLayerMissing.forEach((item) => {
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

export function isEarthquakeCaseReady(project) {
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
