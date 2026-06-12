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

export function buildOutputs(data, modeled, validationWarnings) {
  const rawLayers = modeled.layers;
  const missingGlobal = collectGlobalMissingItems(rawLayers, data.project);
  const warnings = [...validationWarnings];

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
  warnings.push(t("warnings.autoResultDisclaimer"));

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
    design_horizontal_coefficient: data.project.designHorizontalCoefficient,
    max_acceleration_gal: data.project.maxAcceleration,
    magnitude: data.project.magnitude,
    regional_factor: data.project.regionalFactor,
    ground_type: data.project.groundType,
    unit_system: "kN-m",
    language: getLanguage(),
  };

  const layers = rawLayers.map((layer) => ({
    layer_id: layer.layer_id,
    parent_layer_id: layer.parent_layer_id,
    top_depth_m: layer.top_depth_m,
    bottom_depth_m: layer.bottom_depth_m,
    center_depth_m: layer.center_depth_m,
    thickness_m: layer.thickness,
    soil_name: layer.soil_name,
    soil_classification: layer.normalized_soil,
    soil_classification_label: t(`soilClasses.${layer.normalized_soil}`),
    unit_weight_kn_m3: layer.unit_weight,
    fc: layer.fc,
    ip: layer.ip,
    d50: layer.d50,
    d10: layer.d10,
    n_values: layer.n_values.map((entry) => ({
      depth_m: entry.depth,
      n: entry.n,
      special: entry.special || "",
      note: entry.note || "",
    })),
    representative_n: layer.n_statistics.representative,
    average_n: layer.n_statistics.average,
    min_n: layer.n_statistics.minimum,
    saturation: layer.saturation,
    saturation_label: t(`saturation.${layer.saturation}`),
    total_overburden_kn_m2: layer.total_overburden_kn_m2,
    effective_overburden_kn_m2: layer.effective_overburden_kn_m2,
    pore_pressure_kn_m2: layer.pore_pressure_kn_m2,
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
      ...layer.notes.map(localizeMessageObject),
      ...(layer.is_split ? [t("notes.splitLayer")] : []),
      ...(layer.needs_engineer_review ? [t("notes.engineerReview")] : []),
      ...(layer.note ? [layer.note] : []),
    ],
  }));

  const jsonObject = {
    project: projectBlock,
    model: {
      type: "1D_geotechnical_liquefaction_model",
      max_depth_m: modeled.maxDepth,
      layers,
    },
    warnings: unique(warnings),
    assumptions: data.project.assumptionNote
      ? [
          {
            type: "user_supplied_assumption",
            note: data.project.assumptionNote,
            disclaimer: t("messages.aiAssumptionPrefix", { note: data.project.assumptionNote }),
          },
        ]
      : [],
  };

  return {
    project: projectBlock,
    model: jsonObject.model,
    warnings: unique(warnings),
    errors: [],
    jsonText: JSON.stringify(jsonObject, null, 2),
    csvText: toCsv(layers),
    aiResponse: buildAiResponse(projectBlock, layers, missingGlobal, data.project.assumptionNote),
    reportText: buildReportText(projectBlock, modeled.maxDepth, layers, missingGlobal, unique(warnings)),
    aiPrompt: buildAiPrompt(projectBlock, layers, missingGlobal, data.project.assumptionNote),
    meta: { maxDepth: modeled.maxDepth },
  };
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
  } else {
    lines.push(t("messages.aiMissingSatisfied"));
  }

  lines.push("");
  lines.push(t("messages.aiAskInput"));
  lines.push(t("messages.aiAskChoice"));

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
  return [
    t("messages.reportHeading"),
    "",
    t("messages.reportInputHeading"),
    `- ${t("fields.groundwaterLevel")}: GL-${project.groundwater_level_m}m`,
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
    t("messages.reportWaterSentence1", { depth: project.groundwater_level_m }),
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
  lines.push(t("messages.aiPromptTitle"));
  lines.push(`${t("fields.projectName")}: ${project.project_name || "-"}`);
  lines.push(`${t("fields.groundwaterLevel")}: GL-${project.groundwater_level_m}m`);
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

export function toCsv(layers) {
  const header = [
    "layer_id",
    "parent_layer_id",
    "top_depth_m",
    "bottom_depth_m",
    "thickness_m",
    "soil_name",
    "soil_classification",
    "soil_classification_label",
    "unit_weight_kn_m3",
    "fc",
    "ip",
    "d50",
    "d10",
    "representative_n",
    "average_n",
    "min_n",
    "saturation",
    "saturation_label",
    "total_overburden_kn_m2",
    "effective_overburden_kn_m2",
    "candidate",
    "candidate_label",
    "liquefaction_screening_status",
    "liquefaction_screening_status_label",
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
    layer.soil_classification_label,
    layer.unit_weight_kn_m3,
    layer.fc,
    layer.ip,
    layer.d50,
    layer.d10,
    layer.representative_n,
    layer.average_n,
    layer.min_n,
    layer.saturation,
    layer.saturation_label,
    layer.total_overburden_kn_m2,
    layer.effective_overburden_kn_m2,
    layer.candidate,
    layer.candidate_label,
    layer.liquefaction_screening_status,
    layer.liquefaction_screening_status_label,
    layer.missing_items.join("|"),
    layer.notes.join("|"),
  ]);

  return [header, ...rows]
    .map((row) => row.map((cell) => csvEscape(cell)).join(","))
    .join("\n");
}
