import {
  t,
  getLanguage,
  localizeMissingItem,
  formatMissingItems,
  localizeMessageObject,
  sectionStep,
} from "./i18n.js";
import { isEarthquakeCaseReady, collectGlobalMissingItems } from "./model.js";
import { unique, formatMaybeNumber, csvEscape } from "./utils.js";
import {
  MODEL_DEPTH_RESOLUTION_M,
  N_VALUE_EXCLUSION_REASONS,
  N_VALUE_SPECIAL_I18N_KEYS,
  OUTPUT_SCHEMA_VERSION,
  OUTPUT_UNITS,
  PRELIMINARY_SCREENING_METHOD,
  SCREENING_DEPTH_M,
  SPLIT_REASONS,
  WATER_UNIT_WEIGHT,
} from "./constants.js";

export function buildOutputs(data, modeled, validationWarnings) {
  const rawLayers = modeled.layers;
  const unassignedNValues = modeled.unassignedNValues || [];
  const nValueAssignmentAudit = modeled.nValueAssignmentAudit || {
    input_count: data.nValues.length,
    source_count: data.nValues.length,
    assigned_source_count: data.nValues.length,
    unassigned_source_count: 0,
    used_source_count: data.nValues.length,
    excluded_source_count: 0,
    trace_count: data.nValues.length,
    used_trace_count: data.nValues.length,
    excluded_trace_count: 0,
    excluded_count: 0,
  };
  const groundwaterLevelUsed = Number.isFinite(modeled.modeledGroundwaterLevel)
    ? modeled.modeledGroundwaterLevel
    : data.project.groundwaterLevel;
  const missingGlobal = collectGlobalMissingItems(rawLayers, data.project);
  const warnings = [...validationWarnings];

  const nValueSourceRecords = [
    ...rawLayers.flatMap((layer) => layer.n_values || []),
    ...unassignedNValues,
  ];
  if (
    nValueSourceRecords.some((entry) =>
      (entry.exclusion_reasons || []).some((reason) =>
        [
          N_VALUE_EXCLUSION_REASONS.GEOMETRIC_BOUNDARY,
          N_VALUE_EXCLUSION_REASONS.DECLARED_BOUNDARY_VALUE,
        ].includes(reason)
      )
    )
  ) {
    warnings.push(t("warnings.nBoundaryExcluded"));
  }

  const specialExcludedSourceCount = new Set(
    nValueSourceRecords
      .filter((entry) =>
        (entry.exclusion_reasons || []).some((reason) =>
          [
            N_VALUE_EXCLUSION_REASONS.CENSORED_OVER_50,
            N_VALUE_EXCLUSION_REASONS.PENETRATION_REFUSAL,
          ].includes(reason)
        )
      )
      .map((entry) => entry.source_id)
  ).size;
  if (specialExcludedSourceCount > 0) {
    warnings.push(t("warnings.specialNExcluded", { count: specialExcludedSourceCount }));
  }
  if (unassignedNValues.length > 0) {
    warnings.push(t("warnings.unassignedNValues", { count: unassignedNValues.length }));
  }

  if (missingGlobal.length > 0) {
    warnings.push(
      t("warnings.missingFormalFL", {
        items: formatMissingItems(missingGlobal),
      })
    );
  }
  if (!isEarthquakeCaseReady(data.project)) {
    warnings.push(t("warnings.missingFormalComputation"));
  }
  if (
    data.project.calculationMethod &&
    data.project.calculationMethod !== PRELIMINARY_SCREENING_METHOD
  ) {
    warnings.push(
      t("warnings.calculationMethodNotApplied", {
        method: data.project.calculationMethod,
      })
    );
  }
  warnings.push(t("warnings.autoResultDisclaimer"));

  const projectBlock = {
    project_name: data.project.projectName,
    site_name: data.project.siteName,
    borehole_id: data.project.boreholeId,
    project_note: data.project.projectNote || null,
    groundwater_level_m: data.project.groundwaterLevel,
    groundwater_level_input_m: data.project.groundwaterLevel,
    groundwater_level_used_m: groundwaterLevelUsed,
    groundwater_basis: data.project.waterLevelBasis || "user_input",
    observation_date: data.project.observationDate || null,
    seasonal_consideration: data.project.seasonalConsideration,
    calculation_method: data.project.calculationMethod,
    n_threshold: data.project.nThreshold,
    ground_surface_elevation_m: data.project.groundElevation,
    design_horizontal_coefficient: data.project.designHorizontalCoefficient,
    max_acceleration_gal: data.project.maxAcceleration,
    magnitude: data.project.magnitude,
    regional_factor: data.project.regionalFactor,
    ground_type: data.project.groundType,
    assumption_note: data.project.assumptionNote || null,
    unit_system: "SI_engineering_mixed_units",
    units: { ...OUTPUT_UNITS },
    language: getLanguage(),
  };

  const layers = rawLayers.map((layer) => ({
    layer_id: layer.layer_id,
    parent_layer_id: layer.parent_layer_id,
    split_reasons: layer.split_reasons || [],
    top_depth_m: layer.top_depth_m,
    bottom_depth_m: layer.bottom_depth_m,
    center_depth_m: layer.center_depth_m,
    thickness_m: layer.thickness,
    soil_name: layer.soil_name,
    soil_classification: layer.normalized_soil,
    soil_classification_label: t(`soilClasses.${layer.normalized_soil}`),
    geological_age: layer.geological_age || null,
    unit_weight_kn_m3: layer.unit_weight,
    fc_percent: layer.fc,
    ip_percent: layer.ip,
    d50_mm: layer.d50,
    d10_mm: layer.d10,
    n_values: layer.n_values.map((entry) => ({
      source_id: entry.source_id,
      source_row: entry.source_row,
      input_depth_m: entry.input_depth_m,
      resolved_depth_m: entry.resolved_depth_m,
      depth_m: entry.resolved_depth_m,
      n: entry.n,
      special: entry.special || "",
      special_label: localizeSpecialNValue(entry.special),
      note: entry.note || "",
      trace_id: entry.trace_id,
      assigned_layer_id: entry.assigned_layer_id,
      matched_layer_ids: entry.matched_layer_ids || [],
      used_in_statistics: entry.used_in_statistics !== false,
      assignment_status: entry.assignment_status || "used",
      exclusion_reasons: entry.exclusion_reasons || [],
    })),
    n_value_trace_count: layer.n_statistics.trace_count ?? layer.n_values.length,
    n_value_used_count: layer.n_statistics.count,
    n_value_excluded_count: layer.n_statistics.excluded_count ?? 0,
    representative_n: layer.n_statistics.representative,
    average_n: layer.n_statistics.average,
    min_n: layer.n_statistics.minimum,
    saturation: layer.saturation,
    saturation_label: t(`saturation.${layer.saturation}`),
    total_overburden_kn_m2: layer.total_overburden_kn_m2,
    raw_effective_overburden_kn_m2: layer.raw_effective_overburden_kn_m2,
    effective_overburden_kn_m2: layer.effective_overburden_kn_m2,
    pore_pressure_kn_m2: layer.pore_pressure_kn_m2,
    negative_effective_stress: Boolean(layer.negative_effective_stress),
    candidate: layer.liquefaction_screening.is_candidate,
    candidate_label: layer.liquefaction_screening.is_candidate
      ? t("candidateLabel.yes")
      : t("candidateLabel.no"),
    liquefaction_screening_status: layer.liquefaction_screening.status,
    liquefaction_screening_status_label: t(`statuses.${layer.liquefaction_screening.status}`),
    missing_items: layer.liquefaction_screening.missing_items,
    missing_items_labels: layer.liquefaction_screening.missing_items.map(localizeMissingItem),
    reasons: layer.liquefaction_screening.reasons.map(localizeMessageObject),
    notes: [
      ...layer.notes.map(localizeOutputMessage),
      ...localizeSplitReasons(layer),
      ...(layer.needs_engineer_review ? [t("notes.engineerReview")] : []),
      ...(layer.note ? [layer.note] : []),
    ],
  }));

  const unassignedNValueOutput = unassignedNValues.map((entry) => ({
    source_id: entry.source_id,
    source_row: entry.source_row,
    input_depth_m: entry.input_depth_m,
    resolved_depth_m: entry.resolved_depth_m,
    n: entry.n,
    special: entry.special || "",
    special_label: localizeSpecialNValue(entry.special),
    note: entry.note || "",
    assignment_status: entry.assignment_status,
    exclusion_reasons: entry.exclusion_reasons || [],
    audit_note: entry.audit_note ? localizeMessageObject(entry.audit_note) : "",
  }));

  const inputSnapshot = {
    project: { ...projectBlock },
    layers: data.layers.map((layer) => ({
      layer_id: layer.layer_id,
      soil_name: layer.soil_name,
      thickness_m: layer.thickness,
      unit_weight_kn_m3: layer.unit_weight,
      fc_percent: layer.fc,
      ip_percent: layer.ip,
      d50_mm: layer.d50,
      d10_mm: layer.d10,
      geological_age: layer.geological_age || null,
      note: layer.note || "",
    })),
    n_values: data.nValues.map((entry) => ({
      source_id: entry.source_id,
      source_row: entry.source_row,
      input_depth_m: entry.input_depth_m,
      resolved_depth_m: entry.resolved_depth_m,
      n: entry.n,
      special: entry.special || "",
      special_label: localizeSpecialNValue(entry.special),
      note: entry.note || "",
    })),
  };

  const scope = {
    mode: "preliminary_screening_only",
    formal_liquefaction_evaluation_performed: false,
    model_depth_resolution_m: MODEL_DEPTH_RESOLUTION_M,
    screening_depth_limit_m: SCREENING_DEPTH_M,
    selected_calculation_method:
      data.project.calculationMethod || PRELIMINARY_SCREENING_METHOD,
    selected_formal_method_applied: false,
    screening_n_basis: "minimum_of_raw_n_values_used_in_statistics",
    field_units: { ...OUTPUT_UNITS },
  };
  const assumptions = [
    {
      type: "screening_scope",
      statement:
        "Candidate extraction only; FL, PL, H1, and Dcy are not calculated.",
    },
    {
      type: "model_geometry",
      layer_boundary_resolution_m: MODEL_DEPTH_RESOLUTION_M,
      split_depth_handling: "rounded_to_model_depth_resolution",
      groundwater_level_used_m: groundwaterLevelUsed,
    },
    {
      type: "stress_calculation",
      evaluation_position: "layer_center",
      pore_pressure_model: "hydrostatic_below_groundwater",
      water_unit_weight_kn_m3: WATER_UNIT_WEIGHT,
      layer_unit_weight_model:
        "one user-supplied total unit weight is applied to every segment of its parent layer",
    },
    {
      type: "n_value_screening",
      correction_applied: false,
      representative_rule: "minimum_of_raw_n_values_used_in_statistics",
      ambiguous_boundary_values_used_in_statistics: false,
      censored_or_refusal_values_used_in_statistics: false,
    },
  ];
  if (data.project.assumptionNote) {
    assumptions.push({
      type: "user_supplied_assumption",
      note: data.project.assumptionNote,
      disclaimer: t("messages.aiAssumptionPrefix", { note: data.project.assumptionNote }),
    });
  }

  const jsonObject = {
    schema_version: OUTPUT_SCHEMA_VERSION,
    scope,
    input_snapshot: inputSnapshot,
    project: projectBlock,
    model: {
      type: "1D_geotechnical_liquefaction_model",
      max_depth_m: modeled.maxDepth,
      depth_resolution_m: MODEL_DEPTH_RESOLUTION_M,
      groundwater_level_used_m: groundwaterLevelUsed,
      screening_depth_limit_m: SCREENING_DEPTH_M,
      n_value_assignment: {
        audit: nValueAssignmentAudit,
        unassigned_n_values: unassignedNValueOutput,
      },
      layers,
    },
    warnings: unique(warnings),
    assumptions,
  };

  return {
    schemaVersion: OUTPUT_SCHEMA_VERSION,
    scope,
    assumptions,
    inputSnapshot,
    project: projectBlock,
    model: jsonObject.model,
    warnings: unique(warnings),
    errors: [],
    jsonText: JSON.stringify(jsonObject, null, 2),
    csvText: toCsv(layers, unassignedNValueOutput),
    aiResponse: buildAiResponse(projectBlock, layers, missingGlobal, data.project.assumptionNote),
    reportText: buildReportText(projectBlock, modeled.maxDepth, layers, missingGlobal, unique(warnings)),
    aiPrompt: buildAiPrompt(projectBlock, layers, missingGlobal, data.project.assumptionNote),
    meta: {
      maxDepth: modeled.maxDepth,
      groundwaterLevelUsed,
      screeningDepth: SCREENING_DEPTH_M,
      schemaVersion: OUTPUT_SCHEMA_VERSION,
    },
  };
}

function localizeSpecialNValue(value) {
  if (!value) {
    return t("special.normal");
  }
  const key = N_VALUE_SPECIAL_I18N_KEYS[value];
  return key ? t(key) : String(value);
}

function localizeOutputMessage(message) {
  if (message?.key !== "notes.specialNExcluded") {
    return localizeMessageObject(message);
  }
  return t(message.key, {
    ...(message.params || {}),
    special: localizeSpecialNValue(message.params?.special),
  });
}

function localizeSplitReasons(layer) {
  const reasons = layer.split_reasons || [];
  if (reasons.length === 0) {
    return layer.is_split ? [t("notes.splitLayer")] : [];
  }
  return reasons.map((reason) => {
    if (reason === SPLIT_REASONS.GROUNDWATER) {
      return t("notes.splitGroundwater");
    }
    if (reason === SPLIT_REASONS.SCREENING_DEPTH) {
      return t("notes.splitScreeningDepth");
    }
    return reason;
  });
}

export function buildAiResponse(project, layers, missingItems, assumptionNote) {
  const candidates = layers.filter((layer) => layer.candidate);
  const candidateText =
    candidates.length > 0
      ? candidates
          .map(
            (layer) =>
              `${layer.layer_id}(${layer.soil_name}, ${layer.top_depth_m}-${layer.bottom_depth_m}m)`
          )
          .join(getLanguage() === "ja" ? "、" : ", ")
      : t("messages.candidateNone");

  const lines = [
    t("messages.aiChecked"),
    t("messages.aiAvailable"),
    "1. " + sectionStep("layerModel"),
    "2. " + sectionStep("saturationSplit"),
    "3. " + sectionStep("nAssignment"),
    "4. " + sectionStep("candidateExtraction"),
    "",
    `${t("resultHeaders.candidate")}: ${candidateText}`,
    "",
  ];

  if (missingItems.length > 0) {
    lines.push(t("messages.aiMissingLine"));
    lines.push(...missingItems.map((item) => `- ${localizeMissingItem(item)}`));
    lines.push("");
    lines.push(t("messages.aiAskInput"));
    lines.push(t("messages.aiAskChoice"));
  } else {
    lines.push(t("messages.aiMissingSatisfied"));
  }

  if (assumptionNote) {
    lines.push("");
    lines.push(t("messages.aiAssumptionPrefix", { note: assumptionNote }));
  }

  lines.push("");
  lines.push(t("messages.aiAttention"));
  lines.push(t("messages.aiAttentionBody1"));
  lines.push(t("messages.aiAttentionBody2"));

  return lines.join("\n");
}

export function buildReportText(project, maxDepth, layers, missingItems, warnings) {
  const candidates = layers.filter((layer) => layer.candidate);
  const groundwaterLevel = Number.isFinite(project.groundwater_level_used_m)
    ? project.groundwater_level_used_m
    : project.groundwater_level_m;
  return [
    t("messages.reportHeading"),
    "",
    t("messages.reportInputHeading"),
    `- ${t("fields.groundwaterLevel")}: GL-${groundwaterLevel}m`,
    `- ${t("messages.reportMaxDepthLabel")}: GL-${maxDepth}m`,
    `- ${t("fields.boreholeId")}: ${project.borehole_id || t("messages.reportNotEntered")}`,
    `- ${t("fields.calculationMethod")}: ${project.calculation_method}`,
    `- ${t("messages.reportEarthquakeLabel")}: ${
      isEarthquakeCaseReady(project) ? t("messages.reportEarthquakeReady") : t("messages.reportEarthquakeMissing")
    }`,
    "",
    t("messages.reportLayerHeading"),
    ...layers.map(
      (layer) =>
        `- ${layer.layer_id}: ${layer.top_depth_m}m - ${layer.bottom_depth_m}m / ${layer.soil_name} / ${layer.saturation_label} / ${t(
          "resultHeaders.repN"
        )}=${formatMaybeNumber(layer.representative_n)}`
    ),
    "",
    t("messages.reportNHeading"),
    ...layers.map(
      (layer) =>
        `- ${layer.layer_id}: avg N=${formatMaybeNumber(layer.average_n)}, min N=${formatMaybeNumber(
          layer.min_n
        )}, rep N=${formatMaybeNumber(layer.representative_n)}`
    ),
    "",
    t("messages.reportWaterHeading"),
    t("messages.reportWaterSentence1", { depth: groundwaterLevel }),
    t("messages.reportWaterSentence2"),
    "",
    t("messages.reportCandidateHeading"),
    ...(candidates.length > 0
      ? candidates.map(
          (layer) =>
            `- ${layer.layer_id}: ${layer.soil_name} / ${layer.top_depth_m}m - ${layer.bottom_depth_m}m / ${layer.liquefaction_screening_status_label}`
        )
      : [`- ${t("messages.reportNoCandidate")}`]),
    "",
    t("messages.reportMissingHeading"),
    ...(missingItems.length > 0
      ? missingItems.map((item) => `- ${localizeMissingItem(item)}`)
      : [`- ${t("messages.reportNoMissing")}`]),
    "",
    t("messages.reportWarningHeading"),
    ...warnings.map((warning) => `- ${warning}`),
  ].join("\n");
}

export function buildAiPrompt(project, layers, missingItems, assumptionNote) {
  const lines = [];
  const groundwaterLevel = Number.isFinite(project.groundwater_level_used_m)
    ? project.groundwater_level_used_m
    : project.groundwater_level_m;
  lines.push(t("messages.aiPromptTitle"));
  lines.push(`${t("fields.projectName")}: ${project.project_name || "-"}`);
  lines.push(`${t("fields.groundwaterLevel")}: GL-${groundwaterLevel}m`);
  lines.push(`${t("fields.calculationMethod")}: ${project.calculation_method}`);
  lines.push(t("messages.aiPromptIntro"));
  layers.forEach((layer) => {
    lines.push(
      `${layer.layer_id}: ${layer.top_depth_m}-${layer.bottom_depth_m}m, ${t("table.soilName")}=${
        layer.soil_name
      }, ${t("resultHeaders.classification")}=${layer.soil_classification}, ${t(
        "resultHeaders.saturation"
      )}=${layer.saturation}, ${t("resultHeaders.repN")}=${formatMaybeNumber(layer.representative_n)}`
    );
  });
  lines.push(
    missingItems.length > 0
      ? `${t("messages.aiPromptMissingLabel")}: ${formatMissingItems(missingItems)}`
      : `${t("messages.aiPromptMissingLabel")}: ${t("messages.aiPromptMainInputsAvailable")}`
  );
  lines.push(
    assumptionNote
      ? `${t("messages.aiPromptAssumptionLabel")}: ${assumptionNote}`
      : t("messages.aiPromptNoAssumption")
  );
  lines.push(t("messages.aiPromptSafe"));
  return lines.join("\n");
}

export function toCsv(layers, unassignedNValues = []) {
  const header = [
    "schema_version",
    "record_type",
    "layer_id",
    "parent_layer_id",
    "split_reasons",
    "top_depth_m",
    "bottom_depth_m",
    "center_depth_m",
    "thickness_m",
    "soil_name",
    "soil_classification",
    "soil_classification_label",
    "geological_age",
    "unit_weight_kn_m3",
    "fc_percent",
    "ip_percent",
    "d50_mm",
    "d10_mm",
    "n_values_trace",
    "n_value_trace_count",
    "n_value_used_count",
    "n_value_excluded_count",
    "representative_n",
    "average_n",
    "min_n",
    "saturation",
    "saturation_label",
    "total_overburden_kn_m2",
    "pore_pressure_kn_m2",
    "raw_effective_overburden_kn_m2",
    "effective_overburden_kn_m2",
    "negative_effective_stress",
    "candidate",
    "candidate_label",
    "liquefaction_screening_status",
    "liquefaction_screening_status_label",
    "missing_items",
    "notes",
    "n_source_id",
    "n_source_row",
    "n_input_depth_m",
    "n_resolved_depth_m",
    "n_value",
    "n_special",
    "n_special_label",
    "n_note",
    "n_assignment_status",
    "n_exclusion_reasons",
    "n_assignment_note",
  ];

  const layerRecords = layers.map((layer) => ({
    schema_version: OUTPUT_SCHEMA_VERSION,
    record_type: "layer",
    layer_id: layer.layer_id,
    parent_layer_id: layer.parent_layer_id,
    split_reasons: layer.split_reasons.join("|"),
    top_depth_m: layer.top_depth_m,
    bottom_depth_m: layer.bottom_depth_m,
    center_depth_m: layer.center_depth_m,
    thickness_m: layer.thickness_m,
    soil_name: layer.soil_name,
    soil_classification: layer.soil_classification,
    soil_classification_label: layer.soil_classification_label,
    geological_age: layer.geological_age,
    unit_weight_kn_m3: layer.unit_weight_kn_m3,
    fc_percent: layer.fc_percent,
    ip_percent: layer.ip_percent,
    d50_mm: layer.d50_mm,
    d10_mm: layer.d10_mm,
    n_values_trace: JSON.stringify(layer.n_values),
    n_value_trace_count: layer.n_value_trace_count,
    n_value_used_count: layer.n_value_used_count,
    n_value_excluded_count: layer.n_value_excluded_count,
    representative_n: layer.representative_n,
    average_n: layer.average_n,
    min_n: layer.min_n,
    saturation: layer.saturation,
    saturation_label: layer.saturation_label,
    total_overburden_kn_m2: layer.total_overburden_kn_m2,
    pore_pressure_kn_m2: layer.pore_pressure_kn_m2,
    raw_effective_overburden_kn_m2: layer.raw_effective_overburden_kn_m2,
    effective_overburden_kn_m2: layer.effective_overburden_kn_m2,
    negative_effective_stress: layer.negative_effective_stress,
    candidate: layer.candidate,
    candidate_label: layer.candidate_label,
    liquefaction_screening_status: layer.liquefaction_screening_status,
    liquefaction_screening_status_label: layer.liquefaction_screening_status_label,
    missing_items: layer.missing_items.join("|"),
    notes: layer.notes.join("|"),
  }));

  const unassignedRecords = unassignedNValues.map((entry) => ({
    schema_version: OUTPUT_SCHEMA_VERSION,
    record_type: "unassigned_n_value",
    n_source_id: entry.source_id,
    n_source_row: entry.source_row,
    n_input_depth_m: entry.input_depth_m,
    n_resolved_depth_m: entry.resolved_depth_m,
    n_value: entry.n,
    n_special: entry.special,
    n_special_label: entry.special_label,
    n_note: entry.note,
    n_assignment_status: entry.assignment_status,
    n_exclusion_reasons: entry.exclusion_reasons.join("|"),
    n_assignment_note: entry.audit_note,
  }));

  const rows = [...layerRecords, ...unassignedRecords].map((record) =>
    header.map((column) => record[column] ?? "")
  );

  return [header, ...rows]
    .map((row) => row.map((cell) => csvEscape(cell)).join(","))
    .join("\n");
}
