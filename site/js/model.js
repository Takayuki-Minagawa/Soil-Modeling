import {
  ALLOWED_N_VALUE_SPECIAL_TYPES,
  EARTHQUAKE_INPUT_RANGES,
  MIN_LAYER_THICKNESS_M,
  MODEL_CENTER_DEPTH_DECIMALS,
  MODEL_DEPTH_DECIMALS,
  MODEL_DEPTH_RESOLUTION_M,
  NON_SOIL_SAND_PATTERN,
  N_VALUE_EXCLUSION_REASONS,
  N_VALUE_SPECIAL_TYPES,
  SCREENING_DEPTH_M,
  SOIL_RULES,
  SPLIT_REASONS,
  WATER_UNIT_WEIGHT,
} from "./constants.js";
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
  const layerIds = new Set();
  const resolvedLayerIntervals = buildResolvedInputLayerIntervals(data.layers);
  const resolvedGroundwaterLevel =
    Number.isFinite(data.project.groundwaterLevel) && data.project.groundwaterLevel >= 0
      ? resolveModelDepth(data.project.groundwaterLevel)
      : null;

  if (!Number.isFinite(data.project.groundwaterLevel)) {
    errors.push(t("errors.groundwaterRequired"));
  } else if (data.project.groundwaterLevel < 0) {
    errors.push(t("errors.groundwaterNonNegative"));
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
    const fc = parseOptionalNumber(layer.fc);
    const ip = parseOptionalNumber(layer.ip);
    const d50 = parseOptionalNumber(layer.d50);
    const d10 = parseOptionalNumber(layer.d10);
    const layerId = String(layer.layer_id || "").trim();

    if (!layerId) {
      errors.push(t("errors.layerIdRequired", { row }));
    } else if (layerIds.has(layerId)) {
      errors.push(t("errors.duplicateLayerId", { id: layerId }));
    } else {
      layerIds.add(layerId);
    }
    if (!String(layer.soil_name || "").trim()) {
      errors.push(t("errors.soilRequired", { row }));
    }
    if (!Number.isFinite(thickness) || thickness <= 0) {
      errors.push(t("errors.thicknessPositive", { row }));
    } else if (thickness < MIN_LAYER_THICKNESS_M) {
      errors.push(t("errors.thicknessMinimum", { row, min: MIN_LAYER_THICKNESS_M }));
    }
    if (!Number.isFinite(unitWeight)) {
      errors.push(t("errors.unitWeightRequired", { row }));
    } else if (unitWeight <= 0) {
      errors.push(t("errors.unitWeightPositive", { row }));
    } else {
      if (
        unitWeight <= WATER_UNIT_WEIGHT &&
        hasSaturatedModelInterval(resolvedLayerIntervals[index], resolvedGroundwaterLevel)
      ) {
        errors.push(
          t("errors.saturatedUnitWeightAboveWater", {
            row,
            value: unitWeight,
            min: WATER_UNIT_WEIGHT,
          })
        );
      }
      if (unitWeight < 5 || unitWeight > 30) {
        warnings.push(t("warnings.unitWeightRange", { row, value: unitWeight }));
      }
    }

    if (hasInputValue(layer.fc) && (!Number.isFinite(fc) || fc < 0 || fc > 100)) {
      errors.push(t("errors.fcRange", { row }));
    }
    if (hasInputValue(layer.ip) && (!Number.isFinite(ip) || ip < 0)) {
      errors.push(t("errors.ipNonNegative", { row }));
    }
    if (hasInputValue(layer.d50) && (!Number.isFinite(d50) || d50 <= 0)) {
      errors.push(t("errors.d50Positive", { row }));
    }
    if (hasInputValue(layer.d10) && (!Number.isFinite(d10) || d10 <= 0)) {
      errors.push(t("errors.d10Positive", { row }));
    }
    if (Number.isFinite(d10) && Number.isFinite(d50) && d10 > d50) {
      errors.push(t("errors.d10NotGreaterThanD50", { row }));
    }
    if (containsSandAndClay(layer.soil_name)) {
      warnings.push(t("warnings.mixedSoil", { row, soil: layer.soil_name }));
    }
  });

  const nThreshold = parseOptionalNumber(data.project.nThreshold);
  if (!Number.isFinite(nThreshold) || nThreshold <= 0) {
    errors.push(t("errors.nThresholdPositive"));
  }

  validateOptionalProjectValueInRange(
    data.project.designHorizontalCoefficient,
    EARTHQUAKE_INPUT_RANGES.designHorizontalCoefficient,
    "errors.designHorizontalCoefficientPositive",
    "errors.designHorizontalCoefficientRange",
    errors
  );
  validateOptionalProjectValueInRange(
    data.project.maxAcceleration,
    EARTHQUAKE_INPUT_RANGES.maxAccelerationGal,
    "errors.maxAccelerationPositive",
    "errors.maxAccelerationRange",
    errors
  );
  validateOptionalProjectValueInRange(
    data.project.magnitude,
    EARTHQUAKE_INPUT_RANGES.magnitude,
    "errors.magnitudePositive",
    "errors.magnitudeRange",
    errors
  );
  validateOptionalProjectValueInRange(
    data.project.regionalFactor,
    EARTHQUAKE_INPUT_RANGES.regionalFactor,
    "errors.regionalFactorPositive",
    "errors.regionalFactorRange",
    errors
  );

  data.nValues.forEach((entry, index) => {
    const row = index + 1;
    const depth = parseOptionalNumber(entry.depth);
    const n = parseOptionalNumber(entry.n);
    const special = normalizeNValueSpecial(entry.special);
    if (!ALLOWED_N_VALUE_SPECIAL_TYPES.includes(special)) {
      errors.push(t("errors.specialUnknown", { row, special }));
    }
    if (!Number.isFinite(depth) || depth < 0) {
      errors.push(t("errors.nDepthRequired", { row }));
    }
    if (!Number.isFinite(n)) {
      errors.push(t("errors.nRequired", { row }));
    } else if (n < 0) {
      errors.push(t("errors.nNegative", { row }));
    } else if (
      n > 50 &&
      special !== N_VALUE_SPECIAL_TYPES.OVER_50 &&
      special !== N_VALUE_SPECIAL_TYPES.PENETRATION_REFUSAL
    ) {
      warnings.push(t("warnings.nOver50", { row, value: n }));
    }
    if (
      Number.isFinite(n) &&
      special === N_VALUE_SPECIAL_TYPES.OVER_50 &&
      n <= 50
    ) {
      errors.push(t("errors.over50Consistency", { row }));
    }
  });

  validateFiniteModelCalculations(data, errors);

  const totalThickness = data.layers.reduce(
    (sum, layer) => sum + (parseOptionalNumber(layer.thickness) || 0),
    0
  );
  const maxNDepth = data.nValues.reduce(
    (max, entry) => Math.max(max, parseOptionalNumber(entry.depth) || 0),
    0
  );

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

function hasInputValue(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function buildResolvedInputLayerIntervals(layers) {
  let cumulativeDepth = 0;
  let geometryIsValid = true;

  return layers.map((layer) => {
    const thickness = parseOptionalNumber(layer.thickness);
    if (!geometryIsValid || !Number.isFinite(thickness) || thickness <= 0) {
      geometryIsValid = false;
      return null;
    }

    const rawTopDepth = cumulativeDepth;
    const rawBottomDepth = rawTopDepth + thickness;
    cumulativeDepth = rawBottomDepth;
    if (!Number.isFinite(rawBottomDepth)) {
      geometryIsValid = false;
      return null;
    }

    const topDepth = resolveModelDepth(rawTopDepth);
    const bottomDepth = resolveModelDepth(rawBottomDepth);
    if (!Number.isFinite(topDepth) || !Number.isFinite(bottomDepth)) {
      geometryIsValid = false;
      return null;
    }

    return { top_depth_m: topDepth, bottom_depth_m: bottomDepth };
  });
}

function hasSaturatedModelInterval(interval, groundwaterLevel) {
  if (!interval || !Number.isFinite(groundwaterLevel)) {
    return false;
  }

  const saturatedTopDepth = Math.max(interval.top_depth_m, groundwaterLevel);
  const saturatedThickness = resolveModelDepth(interval.bottom_depth_m - saturatedTopDepth);
  return saturatedThickness >= MODEL_DEPTH_RESOLUTION_M;
}

function validateOptionalProjectValueInRange(
  value,
  range,
  positiveErrorKey,
  rangeErrorKey,
  errors
) {
  if (!hasInputValue(value)) {
    return;
  }
  const parsed = parseOptionalNumber(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    errors.push(t(positiveErrorKey));
  } else if (!isValueWithinRange(parsed, range)) {
    errors.push(t(rangeErrorKey, { min: range.min, max: range.max }));
  }
}

function isValueWithinRange(value, range) {
  return Number.isFinite(value) && value >= range.min && value <= range.max;
}

function normalizeNValueSpecial(value) {
  return value === null || value === undefined ? "" : String(value).trim();
}

function validateFiniteModelCalculations(data, errors) {
  const reportedFields = new Set();
  let cumulativeDepth = 0;
  let cumulativeStress = 0;

  const reportOverflow = (field) => {
    if (!reportedFields.has(field)) {
      reportedFields.add(field);
      errors.push(t("errors.numericOverflow", { field }));
    }
  };

  data.layers.forEach((layer, index) => {
    const thickness = parseOptionalNumber(layer.thickness);
    const unitWeight = parseOptionalNumber(layer.unit_weight);
    if (!Number.isFinite(thickness) || !Number.isFinite(unitWeight)) {
      return;
    }

    if (!canRoundFinite(thickness, 3)) {
      reportOverflow(`layer_thickness[${index + 1}]`);
    }

    const nextDepth = cumulativeDepth + thickness;
    if (!canRoundFinite(nextDepth, 3)) {
      reportOverflow("total_layer_thickness");
    }
    if (!canRoundFinite(WATER_UNIT_WEIGHT * Math.abs(nextDepth), 2)) {
      reportOverflow("hydrostatic_pressure_depth");
    }
    cumulativeDepth = nextDepth;

    const stressIncrement = unitWeight * thickness;
    const nextStress = cumulativeStress + stressIncrement;
    if (!canRoundFinite(stressIncrement, 2) || !canRoundFinite(nextStress, 2)) {
      reportOverflow(`unit_weight_times_thickness[${index + 1}]`);
    }
    cumulativeStress = nextStress;
  });

  let nValueSum = 0;
  data.nValues.forEach((entry, index) => {
    const depth = parseOptionalNumber(entry.depth);
    const n = parseOptionalNumber(entry.n);
    if (Number.isFinite(depth) && !canRoundFinite(depth, 3)) {
      reportOverflow(`n_value_depth[${index + 1}]`);
    }
    if (!Number.isFinite(n)) {
      return;
    }
    if (!canRoundFinite(n, 2)) {
      reportOverflow(`n_value[${index + 1}]`);
    }
    nValueSum += n;
    if (!canRoundFinite(nValueSum, 2)) {
      reportOverflow("n_value_sum");
    }
  });

  const groundwaterLevel = parseOptionalNumber(data.project.groundwaterLevel);
  if (
    Number.isFinite(groundwaterLevel) &&
    !canRoundFinite(WATER_UNIT_WEIGHT * Math.abs(groundwaterLevel), 2)
  ) {
    reportOverflow("groundwater_level");
  }

  const nThreshold = parseOptionalNumber(data.project.nThreshold);
  if (Number.isFinite(nThreshold) && !canRoundFinite(nThreshold, 2)) {
    reportOverflow("n_threshold");
  }
}

function canRoundFinite(value, digits) {
  return Number.isFinite(value) && Number.isFinite(value * 10 ** digits);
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
      .map((entry, index) => {
        const inputDepth = parseOptionalNumber(entry.depth);
        const sourceRow = Number.isInteger(entry.source_row) ? entry.source_row : index + 1;
        const sourceId = String(entry.source_id || "").trim() || `N${sourceRow}`;
        return {
          source_id: sourceId,
          source_row: sourceRow,
          depth: inputDepth,
          input_depth_m: inputDepth,
          resolved_depth_m: Number.isFinite(inputDepth) ? resolveModelDepth(inputDepth) : null,
          n: parseOptionalNumber(entry.n),
          special: normalizeNValueSpecial(entry.special),
          note: entry.note,
        };
      })
      .sort(compareNValueSources),
  };
}

function compareNValueSources(a, b) {
  const aDepth = Number.isFinite(a.resolved_depth_m) ? a.resolved_depth_m : Infinity;
  const bDepth = Number.isFinite(b.resolved_depth_m) ? b.resolved_depth_m : Infinity;
  return aDepth - bDepth || a.source_row - b.source_row;
}

export function normalizeSoil(soilName) {
  const normalizedName = String(soilName || "").trim();
  if (
    !normalizedName ||
    containsSandAndClay(normalizedName) ||
    NON_SOIL_SAND_PATTERN.test(normalizedName)
  ) {
    return { normalized: "unknown", candidate: false, review: true };
  }

  const match = SOIL_RULES.find((rule) => rule.pattern.test(normalizedName));
  if (match) {
    return match;
  }
  return { normalized: "unknown", candidate: false, review: true };
}

export function buildModel(data) {
  const baseLayers = [];
  let currentDepth = 0;

  data.layers.forEach((layer) => {
    const rawTop = currentDepth;
    const rawBottom = currentDepth + layer.thickness;
    const top = resolveModelDepth(rawTop);
    const bottom = resolveModelDepth(rawBottom);
    baseLayers.push({
      ...layer,
      top_depth_m: top,
      bottom_depth_m: bottom,
      center_depth_m: round((top + bottom) / 2, MODEL_CENTER_DEPTH_DECIMALS),
      thickness: resolveModelDepth(bottom - top),
      parent_layer_id: layer.layer_id,
      is_split: false,
      split_reasons: [],
      saturation: "unsaturated",
    });
    currentDepth = rawBottom;
  });

  const modeledGroundwaterLevel = Number.isFinite(data.project.groundwaterLevel)
    ? resolveModelDepth(data.project.groundwaterLevel)
    : data.project.groundwaterLevel;
  const depthSplitLayers = splitLayersAtScreeningDepth(baseLayers);
  const splitLayers = splitLayersByGroundwater(
    depthSplitLayers,
    modeledGroundwaterLevel
  );
  const nValueAssignment = assignNValuesWithAudit(splitLayers, data.nValues);
  const layersWithStress = calculateStress(nValueAssignment.layers, modeledGroundwaterLevel);
  return {
    layers: screenLayers(layersWithStress, data.project),
    maxDepth: baseLayers.length > 0 ? baseLayers[baseLayers.length - 1].bottom_depth_m : 0,
    modeledGroundwaterLevel,
    unassignedNValues: nValueAssignment.unassignedNValues,
    nValueAssignmentAudit: nValueAssignment.audit,
  };
}

export function splitLayersAtScreeningDepth(layers, screeningDepth = SCREENING_DEPTH_M) {
  if (!Number.isFinite(screeningDepth)) {
    return layers.map(withNormalizedSplitMetadata);
  }

  const resolvedScreeningDepth = resolveModelDepth(screeningDepth);
  if (!Number.isFinite(resolvedScreeningDepth)) {
    return layers.map(withNormalizedSplitMetadata);
  }

  const usedIds = new Set(layers.map((layer) => layer.layer_id));
  return layers.flatMap((layer) => {
    const normalizedLayer = withNormalizedSplitMetadata(layer);
    if (!canSplitLayerAtDepth(normalizedLayer, resolvedScreeningDepth)) {
      return [normalizedLayer];
    }

    return [
      createSplitLayer(
        normalizedLayer,
        makeUniqueLayerId(`${normalizedLayer.layer_id}s1`, usedIds),
        normalizedLayer.top_depth_m,
        resolvedScreeningDepth,
        normalizedLayer.saturation,
        SPLIT_REASONS.SCREENING_DEPTH
      ),
      createSplitLayer(
        normalizedLayer,
        makeUniqueLayerId(`${normalizedLayer.layer_id}s2`, usedIds),
        resolvedScreeningDepth,
        normalizedLayer.bottom_depth_m,
        normalizedLayer.saturation,
        SPLIT_REASONS.SCREENING_DEPTH
      ),
    ];
  });
}

export function splitLayersByGroundwater(layers, groundwaterLevel) {
  const resolvedGroundwaterLevel = Number.isFinite(groundwaterLevel)
    ? resolveModelDepth(groundwaterLevel)
    : null;
  if (!Number.isFinite(resolvedGroundwaterLevel) || resolvedGroundwaterLevel <= 0) {
    return layers.map((layer) => ({
      ...withNormalizedSplitMetadata(layer),
      saturation: "saturated",
    }));
  }

  const usedIds = new Set(layers.map((layer) => layer.layer_id));
  return layers.flatMap((layer) => {
    const normalizedLayer = withNormalizedSplitMetadata(layer);
    if (!canSplitLayerAtDepth(normalizedLayer, resolvedGroundwaterLevel)) {
      const coincidesWithScreeningSplit =
        normalizedLayer.split_reasons.includes(SPLIT_REASONS.SCREENING_DEPTH) &&
        (nearlyEqual(resolvedGroundwaterLevel, normalizedLayer.top_depth_m) ||
          nearlyEqual(resolvedGroundwaterLevel, normalizedLayer.bottom_depth_m));
      return [
        {
          ...normalizedLayer,
          split_reasons: coincidesWithScreeningSplit
            ? appendSplitReason(normalizedLayer.split_reasons, SPLIT_REASONS.GROUNDWATER)
            : normalizedLayer.split_reasons,
          saturation:
            resolvedGroundwaterLevel <= normalizedLayer.top_depth_m
              ? "saturated"
              : "unsaturated",
        },
      ];
    }

    return [
      createSplitLayer(
        normalizedLayer,
        makeUniqueLayerId(`${normalizedLayer.layer_id}a`, usedIds),
        normalizedLayer.top_depth_m,
        resolvedGroundwaterLevel,
        "unsaturated",
        SPLIT_REASONS.GROUNDWATER
      ),
      createSplitLayer(
        normalizedLayer,
        makeUniqueLayerId(`${normalizedLayer.layer_id}b`, usedIds),
        resolvedGroundwaterLevel,
        normalizedLayer.bottom_depth_m,
        "saturated",
        SPLIT_REASONS.GROUNDWATER
      ),
    ];
  });
}

function withNormalizedSplitMetadata(layer) {
  return {
    ...layer,
    is_split: Boolean(layer.is_split),
    split_reasons: [...new Set(layer.split_reasons || [])],
  };
}

function appendSplitReason(reasons, reason) {
  return [...new Set([...(reasons || []), reason])];
}

function resolveModelDepth(depth) {
  return round(depth, MODEL_DEPTH_DECIMALS);
}

function canSplitLayerAtDepth(layer, splitDepth) {
  const topDepth = resolveModelDepth(layer.top_depth_m);
  const bottomDepth = resolveModelDepth(layer.bottom_depth_m);
  if (
    !Number.isFinite(splitDepth) ||
    !Number.isFinite(topDepth) ||
    !Number.isFinite(bottomDepth) ||
    splitDepth <= topDepth ||
    splitDepth >= bottomDepth
  ) {
    return false;
  }

  const upperThickness = resolveModelDepth(splitDepth - topDepth);
  const lowerThickness = resolveModelDepth(bottomDepth - splitDepth);
  return (
    upperThickness >= MODEL_DEPTH_RESOLUTION_M &&
    lowerThickness >= MODEL_DEPTH_RESOLUTION_M
  );
}

function createSplitLayer(layer, layerId, topDepth, bottomDepth, saturation, reason) {
  const resolvedTopDepth = resolveModelDepth(topDepth);
  const resolvedBottomDepth = resolveModelDepth(bottomDepth);
  return {
    ...layer,
    layer_id: layerId,
    top_depth_m: resolvedTopDepth,
    bottom_depth_m: resolvedBottomDepth,
    center_depth_m: round(
      (resolvedTopDepth + resolvedBottomDepth) / 2,
      MODEL_CENTER_DEPTH_DECIMALS
    ),
    thickness: resolveModelDepth(resolvedBottomDepth - resolvedTopDepth),
    saturation,
    is_split: true,
    split_reasons: appendSplitReason(layer.split_reasons, reason),
  };
}

function makeUniqueLayerId(preferredId, usedIds) {
  if (!usedIds.has(preferredId)) {
    usedIds.add(preferredId);
    return preferredId;
  }

  let suffix = 2;
  let candidate = `${preferredId}_${suffix}`;
  while (usedIds.has(candidate)) {
    suffix += 1;
    candidate = `${preferredId}_${suffix}`;
  }
  usedIds.add(candidate);
  return candidate;
}

export function assignNValues(layers, nValues) {
  return assignNValuesWithAudit(layers, nValues).layers;
}

export function assignNValuesWithAudit(layers, nValues) {
  const assignments = layers.map(() => []);
  const sources = (nValues || []).map(prepareNValueSource);
  const unassignedNValues = [];

  sources.forEach((entry) => {
    const matches = [];
    const assignmentDepth = entry.resolved_depth_m;
    const hasValidAssignmentDepth = Number.isFinite(assignmentDepth) && assignmentDepth >= 0;
    if (hasValidAssignmentDepth) {
      layers.forEach((layer, index) => {
        const topDepth = resolveModelDepth(layer.top_depth_m);
        const bottomDepth = resolveModelDepth(layer.bottom_depth_m);
        const inLayer = assignmentDepth > topDepth && assignmentDepth < bottomDepth;
        const onUpperBoundary = nearlyEqual(assignmentDepth, topDepth);
        const onLowerBoundary = nearlyEqual(assignmentDepth, bottomDepth);
        if (inLayer || onUpperBoundary || onLowerBoundary) {
          matches.push({ index, onBoundary: onUpperBoundary || onLowerBoundary });
        }
      });
    }

    if (!hasValidAssignmentDepth || matches.length === 0) {
      const reason = hasValidAssignmentDepth
        ? N_VALUE_EXCLUSION_REASONS.OUTSIDE_MODEL_DEPTH
        : N_VALUE_EXCLUSION_REASONS.INVALID_DEPTH;
      unassignedNValues.push(createUnassignedNValue(entry, reason));
      return;
    }

    const matchedLayerIds = matches.map(({ index }) => layers[index].layer_id);
    matches.forEach(({ index, onBoundary }) => {
      const layer = layers[index];
      const exclusionReasons = buildNValueExclusionReasons(entry, matches.length > 1);
      assignments[index].push({
        ...entry,
        trace_id: `${entry.source_id}:${layer.layer_id}`,
        assigned_layer_id: layer.layer_id,
        matched_layer_ids: matchedLayerIds,
        used_in_statistics: exclusionReasons.length === 0,
        assignment_status: buildNValueAssignmentStatus(exclusionReasons, onBoundary),
        exclusion_reasons: exclusionReasons,
      });
    });
  });

  const assignedLayers = layers.map((layer, layerIndex) => {
    const assigned = assignments[layerIndex];
    const noteObjects = [];

    assigned.forEach((entry) => {
      if (
        entry.exclusion_reasons.includes(N_VALUE_EXCLUSION_REASONS.GEOMETRIC_BOUNDARY) ||
        entry.exclusion_reasons.includes(N_VALUE_EXCLUSION_REASONS.DECLARED_BOUNDARY_VALUE)
      ) {
        noteObjects.push({
          key: "notes.nBoundary",
          params: { depth: entry.resolved_depth_m },
        });
      }
      if (
        entry.exclusion_reasons.includes(N_VALUE_EXCLUSION_REASONS.CENSORED_OVER_50) ||
        entry.exclusion_reasons.includes(N_VALUE_EXCLUSION_REASONS.PENETRATION_REFUSAL) ||
        entry.exclusion_reasons.includes(N_VALUE_EXCLUSION_REASONS.INVALID_SPECIAL_TYPE)
      ) {
        noteObjects.push({
          key: "notes.specialNExcluded",
          params: {
            depth: entry.resolved_depth_m,
            special: entry.special,
          },
        });
      }
    });

    const usedEntries = assigned.filter(
      (entry) => entry.used_in_statistics && Number.isFinite(entry.n)
    );
    const nValuesOnly = usedEntries.map((entry) => entry.n).filter(Number.isFinite);
    if (nValuesOnly.length === 0) {
      noteObjects.push({ key: "notes.nMissing" });
    }

    const sourceIds = new Set(assigned.map((entry) => entry.source_id));
    const usedSourceIds = new Set(usedEntries.map((entry) => entry.source_id));
    const excludedEntries = assigned.filter((entry) => !entry.used_in_statistics);
    const excludedSourceIds = new Set(excludedEntries.map((entry) => entry.source_id));

    return {
      ...layer,
      n_values: assigned,
      notes: noteObjects,
      n_statistics: {
        count: usedEntries.length,
        source_count: sourceIds.size,
        used_source_count: usedSourceIds.size,
        excluded_source_count: excludedSourceIds.size,
        trace_count: assigned.length,
        excluded_count: excludedEntries.length,
        average: nValuesOnly.length > 0 ? round(average(nValuesOnly), 2) : null,
        minimum: nValuesOnly.length > 0 ? Math.min(...nValuesOnly) : null,
        representative: nValuesOnly.length > 0 ? Math.min(...nValuesOnly) : null,
      },
    };
  });

  return {
    layers: assignedLayers,
    unassignedNValues,
    audit: buildNValueAssignmentAudit(sources, assignedLayers, unassignedNValues),
  };
}

function prepareNValueSource(entry, index) {
  const inputDepth = Number.isFinite(entry.input_depth_m)
    ? entry.input_depth_m
    : parseOptionalNumber(entry.depth);
  const sourceRow = Number.isInteger(entry.source_row) ? entry.source_row : index + 1;
  const providedSourceId = String(entry.source_id || "").trim();
  const sourceId = providedSourceId || `N${sourceRow}`;
  const resolvedDepth = Number.isFinite(entry.resolved_depth_m)
    ? resolveModelDepth(entry.resolved_depth_m)
    : Number.isFinite(inputDepth)
      ? resolveModelDepth(inputDepth)
      : null;

  return {
    ...entry,
    source_id: sourceId,
    source_row: sourceRow,
    depth: inputDepth,
    input_depth_m: inputDepth,
    resolved_depth_m: resolvedDepth,
    n: parseOptionalNumber(entry.n),
    special: normalizeNValueSpecial(entry.special),
  };
}

function buildNValueExclusionReasons(entry, isAmbiguousGeometricBoundary) {
  const reasons = [];
  if (isAmbiguousGeometricBoundary) {
    reasons.push(N_VALUE_EXCLUSION_REASONS.GEOMETRIC_BOUNDARY);
  }
  if (entry.special === N_VALUE_SPECIAL_TYPES.BOUNDARY_VALUE) {
    reasons.push(N_VALUE_EXCLUSION_REASONS.DECLARED_BOUNDARY_VALUE);
  }
  if (entry.special === N_VALUE_SPECIAL_TYPES.OVER_50) {
    reasons.push(N_VALUE_EXCLUSION_REASONS.CENSORED_OVER_50);
  }
  if (entry.special === N_VALUE_SPECIAL_TYPES.PENETRATION_REFUSAL) {
    reasons.push(N_VALUE_EXCLUSION_REASONS.PENETRATION_REFUSAL);
  }
  if (!ALLOWED_N_VALUE_SPECIAL_TYPES.includes(entry.special)) {
    reasons.push(N_VALUE_EXCLUSION_REASONS.INVALID_SPECIAL_TYPE);
  }
  if (!Number.isFinite(entry.n)) {
    reasons.push(N_VALUE_EXCLUSION_REASONS.INVALID_N_VALUE);
  }
  return reasons;
}

function buildNValueAssignmentStatus(exclusionReasons, onBoundary) {
  if (exclusionReasons.includes(N_VALUE_EXCLUSION_REASONS.CENSORED_OVER_50)) {
    return "over_50_excluded";
  }
  if (exclusionReasons.includes(N_VALUE_EXCLUSION_REASONS.PENETRATION_REFUSAL)) {
    return "penetration_refusal_excluded";
  }
  if (
    exclusionReasons.includes(N_VALUE_EXCLUSION_REASONS.INVALID_SPECIAL_TYPE) ||
    exclusionReasons.includes(N_VALUE_EXCLUSION_REASONS.INVALID_N_VALUE)
  ) {
    return "invalid_excluded";
  }
  if (
    exclusionReasons.includes(N_VALUE_EXCLUSION_REASONS.GEOMETRIC_BOUNDARY) ||
    exclusionReasons.includes(N_VALUE_EXCLUSION_REASONS.DECLARED_BOUNDARY_VALUE)
  ) {
    return "boundary_excluded";
  }
  if (exclusionReasons.length > 0) {
    return "invalid_excluded";
  }
  return onBoundary ? "single_boundary_used" : "interior_used";
}

function createUnassignedNValue(entry, reason) {
  return {
    ...entry,
    trace_id: null,
    assigned_layer_id: null,
    matched_layer_ids: [],
    used_in_statistics: false,
    assignment_status: "unassigned",
    exclusion_reasons: [...new Set([...buildNValueExclusionReasons(entry, false), reason])],
    note: entry.note,
    audit_note: {
      key: "notes.unassignedNValue",
      params: { depth: entry.resolved_depth_m },
    },
  };
}

function buildNValueAssignmentAudit(sources, layers, unassignedNValues) {
  const traces = layers.flatMap((layer) => layer.n_values);
  const sourceIds = new Set(sources.map((entry) => entry.source_id));
  const assignedSourceIds = new Set(traces.map((entry) => entry.source_id));
  const unassignedSourceIds = new Set(unassignedNValues.map((entry) => entry.source_id));
  const usedTraces = traces.filter((entry) => entry.used_in_statistics);
  const excludedTraces = traces.filter((entry) => !entry.used_in_statistics);
  const usedSourceIds = new Set(usedTraces.map((entry) => entry.source_id));
  const excludedSourceIds = new Set([
    ...excludedTraces.map((entry) => entry.source_id),
    ...unassignedNValues.map((entry) => entry.source_id),
  ]);

  return {
    input_count: sources.length,
    source_count: sourceIds.size,
    assigned_source_count: assignedSourceIds.size,
    unassigned_source_count: unassignedSourceIds.size,
    used_source_count: usedSourceIds.size,
    excluded_source_count: excludedSourceIds.size,
    trace_count: traces.length,
    used_trace_count: usedTraces.length,
    excluded_trace_count: excludedTraces.length,
    excluded_count: excludedSourceIds.size,
  };
}

export function calculateStress(layers, groundwaterLevel) {
  let cumulativeStressAtTop = 0;
  return layers.map((layer) => {
    const thickness = layer.bottom_depth_m - layer.top_depth_m;
    const stressAtCenter = cumulativeStressAtTop + layer.unit_weight * (thickness / 2);
    const waterDepth = Math.max(0, layer.center_depth_m - groundwaterLevel);
    const porePressure = layer.saturation === "saturated" ? WATER_UNIT_WEIGHT * waterDepth : 0;
    const rawEffectiveStress = stressAtCenter - porePressure;
    const negativeEffectiveStress = rawEffectiveStress < 0;
    const notes = (Array.isArray(layer.notes) ? layer.notes : []).filter(
      (note) => note?.key !== "notes.negativeEffectiveStress"
    );
    if (negativeEffectiveStress) {
      notes.push({
        key: "notes.negativeEffectiveStress",
        params: { value: round(rawEffectiveStress, 2) },
      });
    }
    const totalAtBottom = cumulativeStressAtTop + layer.unit_weight * thickness;
    cumulativeStressAtTop = totalAtBottom;

    return {
      ...layer,
      notes,
      total_overburden_kn_m2: round(stressAtCenter, 2),
      raw_effective_overburden_kn_m2: round(rawEffectiveStress, 6),
      effective_overburden_kn_m2: round(rawEffectiveStress, 2),
      pore_pressure_kn_m2: round(porePressure, 2),
      negative_effective_stress: negativeEffectiveStress,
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

    const withinDepth =
      layer.top_depth_m < SCREENING_DEPTH_M &&
      (layer.bottom_depth_m < SCREENING_DEPTH_M ||
        nearlyEqual(layer.bottom_depth_m, SCREENING_DEPTH_M));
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
      if (!Number.isFinite(layer.n_statistics.representative) || needsEngineerReview) {
        status = "review";
      } else {
        status = missingItems.length > 0 ? "candidate" : "possible";
      }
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
      missing.add(item);
    });
  });
  if (!isEarthquakeCaseReady(project)) {
    missing.add("earthquake_case");
  }
  return [...missing];
}

export function isEarthquakeCaseReady(project) {
  const designHorizontalCoefficientReady = [
    project.designHorizontalCoefficient,
    project.design_horizontal_coefficient,
  ].some((value) =>
    isValueWithinRange(value, EARTHQUAKE_INPUT_RANGES.designHorizontalCoefficient)
  );
  const maxAccelerationReady = [
    project.maxAcceleration,
    project.max_acceleration_gal,
  ].some((value) => isValueWithinRange(value, EARTHQUAKE_INPUT_RANGES.maxAccelerationGal));
  return designHorizontalCoefficientReady || maxAccelerationReady;
}
