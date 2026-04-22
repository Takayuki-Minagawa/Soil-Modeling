const DRAFT_KEY = "liquefaction-model-studio-draft-v2";
const PREF_KEY = "liquefaction-model-studio-preferences-v2";
const WATER_UNIT_WEIGHT = 9.81;
const DEFAULT_N_THRESHOLD = 20;
const systemThemeMedia = window.matchMedia("(prefers-color-scheme: dark)");

const TRANSLATIONS = {
  ja: {
    meta: {
      title: "Liquefaction Model Studio",
      description:
        "液状化解析用の一次元地盤モデルを整理し、地下水位分割、N値割当、候補層抽出、JSON/CSV出力まで行う静的Webアプリ",
    },
    hero: {
      eyebrow: "Geotechnical Screening Workspace",
      title: "Liquefaction Model Studio",
      copy:
        "層厚、土質、単位体積重量、N値、地下水位から、液状化解析や判定準備に使える一次元地盤モデルを整理します。正式なFL/PL判定に必要な情報が不足している場合は、不足項目と技術者確認事項を明示します。",
      scopeTitle: "初期版の範囲",
      scopeItems: [
        "地層深度の自動計算",
        "地下水位による層分割",
        "N値の層別割当と代表値整理",
        "液状化判定候補層の抽出",
        "JSON / CSV / レポート出力",
      ],
    },
    controls: {
      language: "言語",
      theme: "表示テーマ",
    },
    languages: {
      ja: "日本語",
      en: "English",
    },
    themes: {
      auto: "自動",
      light: "ライト",
      dark: "ダーク",
    },
    sections: {
      manualTag: "Manual",
      manual: "簡易マニュアル",
      inputTag: "Input",
      project: "プロジェクト情報",
      conditionsTag: "Conditions",
      conditions: "地下水位と判定条件",
      layersTag: "Layers",
      layers: "地層入力テーブル",
      nValuesTag: "N-Values",
      nValues: "N値入力テーブル",
      runTag: "Run",
      run: "解析と出力",
      summaryTag: "Summary",
      precheck: "解析前チェック",
      warningsTag: "Warnings",
      warnings: "警告と技術者確認事項",
      visualizationTag: "Visualization",
      stratigraphy: "地層柱状図",
      nChart: "N値深度分布",
      resultsTag: "Results",
      resultTable: "解析モデル表",
      narrativeTag: "Narrative",
      aiResponse: "AI応答テンプレート",
      jsonTag: "JSON",
      modelOutput: "モデル出力",
      reportTag: "Report",
      reportDraft: "レポート草案",
    },
    fields: {
      projectName: "プロジェクト名",
      siteName: "地点名",
      boreholeId: "ボーリング孔番号",
      groundElevation: "地表面標高 (m)",
      projectNote: "備考",
      groundwaterLevel: "地下水位 GL-m",
      waterLevelBasis: "水位の根拠",
      observationDate: "観測日",
      seasonalConsideration: "季節変動を考慮",
      calculationMethod: "採用基準",
      nThreshold: "候補層のN値閾値",
      designHorizontalCoefficient: "設計水平震度",
      maxAcceleration: "最大加速度 (gal)",
      magnitude: "マグニチュード",
      regionalFactor: "地域係数",
      groundType: "地盤種別",
      assumptionNote: "ユーザー仮定",
    },
    placeholders: {
      projectName: "例: liquefaction_model_project",
      siteName: "例: ○○造成地",
      boreholeId: "例: BH-1",
      waterLevelBasis: "例: user_input / 観測井 / 孔内水位",
      optional: "任意",
      assumptionNote:
        "仮定値を使う場合のみ記載。設計用確定値ではないことを明示します。",
      layerId: "L1",
      soilName: "例: 砂",
      thickness: "1.50",
      unitWeight: "18.0",
      geologicalAge: "例: 沖積",
      depth: "1.0",
      nValue: "5",
      rowNote: "任意",
    },
    seasonal: {
      unchecked: "未確認",
      considered: "考慮済み",
      notConsidered: "未考慮",
    },
    special: {
      normal: "通常",
      penetrationRefusal: "貫入不能",
      over50: "50超",
      boundaryValue: "層境界値",
    },
    buttons: {
      loadSample: "サンプル読込",
      addLayer: "層を追加",
      addNValue: "N値を追加",
      clear: "入力クリア",
      analyze: "モデル作成",
      downloadJson: "JSONを保存",
      downloadCsv: "CSVを保存",
      copyPrompt: "AIプロンプトをコピー",
      copied: "コピー済み",
      copyFailed: "コピー失敗",
      print: "レポート印刷",
      delete: "削除",
    },
    table: {
      layerId: "層番号",
      soilName: "土質",
      thickness: "層厚 (m)",
      unitWeight: "γ (kN/m³)",
      fc: "FC (%)",
      ip: "IP",
      d50: "D50 (mm)",
      d10: "D10 (mm)",
      geologicalAge: "地質年代",
      note: "備考",
      depth: "深度 (m)",
      nValue: "N値",
      specialValue: "特殊値",
    },
    resultHeaders: {
      layer: "層",
      top: "上端",
      bottom: "下端",
      thickness: "層厚",
      soil: "土質",
      classification: "分類",
      saturation: "水位区分",
      repN: "代表N",
      minN: "最小N",
      totalStress: "σv",
      effectiveStress: "σ'v",
      candidate: "候補",
      status: "ステータス",
      missing: "不足項目",
      note: "備考",
    },
    states: {
      precheckWaiting:
        "モデル作成を実行すると、作成可能な内容と不足項目をここに表示します。",
      stratigraphyWaiting: "モデル作成後に柱状図を表示します。",
      nChartWaiting: "モデル作成後にN値分布を表示します。",
      resultWaiting: "モデル作成前です。",
      aiResponseWaiting: "入力確認後の応答文をここに表示します。",
      reportWaiting: "レポートはモデル作成後に生成されます。",
    },
    manual: {
      cards: [
        {
          title: "1. 入力の流れ",
          body:
            "まずプロジェクト情報、地下水位、地層テーブル、N値テーブルを入力します。最低限必要なのは層厚、土質、単位体積重量、N値、地下水位です。",
          bullets: [
            "層厚は0より大きい値を入力してください。",
            "N値深度はGLからの深度として扱います。",
            "地下水位が層内に入る場合、その層は自動分割されます。",
          ],
        },
        {
          title: "2. 解析結果の見方",
          body:
            "結果表には各層の深度、飽和区分、代表N値、全上載圧、有効上載圧、候補層判定、不足項目を表示します。",
          bullets: [
            "候補層は地層柱状図で実線表示されます。",
            "候補外は破線表示です。",
            "正式判定に必要な不足項目は警告欄とAI応答欄に再掲されます。",
          ],
        },
        {
          title: "3. 注意事項",
          body:
            "このアプリは液状化解析用のモデル整理を支援するもので、最終的な設計判断を自動化するものではありません。",
          bullets: [
            "FC、IP、D50、D10、地震動条件が不足する場合、正式なFL/PL/H1/Dcy計算は行いません。",
            "仮定値を使う場合は必ず備考に残し、技術者確認を前提にしてください。",
            "JSONとCSVは解析ソフトや報告書作成の下準備に利用できます。",
          ],
        },
      ],
    },
    messages: {
      noWarnings: "エラーや追加警告はありません。",
      clearDone: "入力をクリアしました。",
      chartCandidateCaption: "候補層は実線、候補外は破線で表示",
      groundwaterLine: "地下水位 GL-{depth}m",
      thresholdLabel: "閾値 N={value}",
      fixErrorsToRender: "入力エラーが解消されると表示します。",
      jsonWaiting: '{"status":"waiting_for_input"}',
      missingItemsResolved: "主な入力不足は解消済みです。",
      candidateCount: "抽出候補層数: {count} 層",
      missingForFL: "正式なFL判定の不足項目: {items}",
      candidateNone: "該当なし",
      reportHeading: "液状化解析用地盤モデル作成結果",
      reportInputHeading: "1. 入力条件",
      reportLayerHeading: "2. 地層構成",
      reportNHeading: "3. N値分布",
      reportWaterHeading: "4. 地下水位による飽和区分",
      reportCandidateHeading: "5. 液状化判定候補層",
      reportMissingHeading: "6. 不足データ",
      reportWarningHeading: "7. 注意事項",
      reportMaxDepthLabel: "最大解析深度",
      reportNotEntered: "未入力",
      reportEarthquakeLabel: "地震動条件",
      reportWaterSentence1:
        "地下水位はGL-{depth}mであり、GL-{depth}m以深を飽和層として扱った。",
      reportWaterSentence2:
        "地下水位が層内に位置する層については、解析上、層を分割した。",
      reportEarthquakeReady: "入力あり",
      reportEarthquakeMissing: "不足",
      reportNoCandidate: "候補層は抽出されませんでした。",
      reportNoMissing:
        "主入力不足なし。ただし正式FL計算モジュールは未実装です。",
      sectionStepLayerModel: "地層構成モデル",
      sectionStepSaturationSplit: "地下水位による飽和・不飽和区分",
      sectionStepNAssignment: "N値の層別整理",
      sectionStepCandidateExtraction: "液状化判定候補層の抽出",
      aiChecked: "入力データを確認しました。",
      aiAvailable: "以下のモデル作成が可能です。",
      aiPromptTitle: "あなたは地盤工学・液状化解析モデル作成を支援するAIです。",
      aiPromptIntro:
        "以下の層構成モデルを前提に、液状化解析用モデルの説明と不足データ整理を行ってください。",
      aiPromptMissingLabel: "不足項目",
      aiPromptMainInputsAvailable: "主要入力は揃っています。",
      aiPromptAssumptionLabel: "仮定",
      aiPromptNoAssumption: "仮定: なし",
      aiPromptSafe: "安全・非液状化を断定せず、技術者確認事項を明示してください。",
      aiMissingLine: "ただし、正式なFL判定には以下が不足しています。",
      aiMissingSatisfied:
        "正式なFL判定に必要な主入力は揃っていますが、初期版では正式FL計算モジュールは未実装です。",
      aiAskInput:
        "正式な液状化判定を行うには、細粒分含有率FC、塑性指数IP、D50、D10、地震動条件が必要です。",
      aiAskChoice:
        "これらを入力しますか。\nまたは、今回は「液状化判定候補層の抽出」までにしますか。",
      aiAssumptionPrefix:
        "以下は仮定値であり、設計用の確定値ではありません。\n{note}\n技術者確認なしに最終判定へ使用しないでください。",
      aiAttention: "注意：",
      aiAttentionBody1:
        "この結果は入力データに基づく液状化解析用モデルの自動整理結果です。",
      aiAttentionBody2:
        "正式な設計・判定には、採用基準、土質試験結果、地下水位設定、地震動条件、技術者確認が必要です。",
      precheckLine5: "5. JSON / CSV 出力",
      precheckFixErrors: "入力エラーがあるため、以下を修正してください。",
      copyPromptFailed:
        "クリップボードへのコピーに失敗しました。ブラウザの権限または実行環境を確認してください。",
    },
    errors: {
      groundwaterRequired: "地下水位は数値で入力してください。",
      atLeastOneLayer: "少なくとも1層以上の地層入力が必要です。",
      atLeastOneNValue: "少なくとも1件以上のN値入力が必要です。",
      layerIdRequired: "地層入力 {row} 行目: 層番号は必須です。",
      soilRequired: "地層入力 {row} 行目: 土質は必須です。",
      thicknessPositive:
        "地層入力 {row} 行目: 層厚は0より大きい値を入力してください。",
      unitWeightRequired:
        "地層入力 {row} 行目: 単位体積重量は必須です。",
      nDepthRequired:
        "N値入力 {row} 行目: 深度は0以上の数値を入力してください。",
      nRequired: "N値入力 {row} 行目: N値は必須です。",
      nNegative: "N値入力 {row} 行目: N値に負値は使用できません。",
    },
    warnings: {
      unitWeightRange:
        "地層入力 {row} 行目: 単位体積重量 {value} kN/m³ は確認が必要です。",
      mixedSoil:
        '地層入力 {row} 行目: 土質名 "{soil}" は砂質土と粘性土の混在表記です。',
      nOver50:
        "N値入力 {row} 行目: N値 {value} は50超のため換算値や特殊値の確認が必要です。",
      groundwaterAbove:
        "地下水位が0未満です。自噴または地表面上水位の扱いを技術者確認してください。",
      groundwaterAtSurface:
        "地下水位がGL=0mです。地表面水位として扱う設定内容を確認してください。",
      groundwaterTooDeep:
        "地下水位が最深度より深いため、全層を不飽和扱いにする前に入力条件を確認してください。",
      insufficientLayerDepth:
        "層厚合計がN値最大深度より浅く、深部地層データが不足しています。",
      earthquakeMissing:
        "地震動条件が未入力のため、正式なFL判定は実行できません。",
      missingFormalFL:
        "正式なFL判定には {items} が不足しています。",
      missingFormalComputation:
        "地震動条件が不足しているため、FL/PL/H1/Dcyの正式計算は実行していません。",
      autoResultDisclaimer:
        "この結果は入力データに基づく液状化解析用モデルの自動整理結果です。最終判断は地盤技術者または設計者が行ってください。",
    },
    notes: {
      nBoundary: "N値深度 {depth}m は層境界に位置するため帰属確認が必要です。",
      nMissing: "N値不足",
      splitLayer: "地下水位で分割したサブレイヤーです。",
      engineerReview: "技術者確認が必要です。",
    },
    reasons: {
      belowWater: "地下水位以深または飽和条件にある。",
      candidateSoil: "土質名が砂質土または埋土系として液状化候補に該当する。",
      withinDepth: "GL-20m以内に位置する。",
      nThreshold: "代表N値が設定閾値以下である。",
      nMissingConservative: "N値不足のため安全側に候補層として扱う。",
      tooDeep: "GL-20m以深である。",
      aboveWater: "地下水位以浅である。",
      nonCandidateSoil: "土質分類が候補土に該当しない。",
      nTooHigh: "代表N値が設定閾値を超える。",
    },
    statuses: {
      possible: "判定可能",
      candidate: "候補層",
      outside: "対象外候補",
      review: "要技術者確認",
    },
    candidateLabel: {
      yes: "候補",
      no: "候補外",
    },
    saturation: {
      saturated: "飽和",
      unsaturated: "不飽和",
    },
    missingItems: {
      fc: "FC",
      ip: "IP",
      d50: "D50",
      d10: "D10",
      earthquake_case: "地震動条件",
      n_values: "N値",
    },
    soilClasses: {
      fine_sand: "細砂",
      medium_sand: "中砂",
      silty_sand: "シルト質砂",
      sandy_silt: "砂質シルト",
      gravelly_sand: "砂礫",
      sand: "砂",
      silt: "シルト",
      clay: "粘土",
      fill: "埋土",
      embankment_fill: "盛土",
      organic_soil: "有機質土",
      humic_soil: "腐植土",
      unknown: "未分類",
    },
  },
  en: {
    meta: {
      title: "Liquefaction Model Studio",
      description:
        "Static web app for organizing a 1D liquefaction analysis ground model, splitting at groundwater, assigning N-values, screening candidate layers, and exporting JSON/CSV.",
    },
    hero: {
      eyebrow: "Geotechnical Screening Workspace",
      title: "Liquefaction Model Studio",
      copy:
        "Organize a 1D ground model for liquefaction analysis or preliminary screening from layer thickness, soil type, unit weight, N-values, and groundwater level. When formal FL/PL evaluation inputs are missing, the app highlights missing items and required engineer review points.",
      scopeTitle: "Initial Scope",
      scopeItems: [
        "Automatic layer depth calculation",
        "Layer splitting at the groundwater level",
        "Layer-based N-value assignment and representative N selection",
        "Liquefaction screening candidate extraction",
        "JSON / CSV / report export",
      ],
    },
    controls: {
      language: "Language",
      theme: "Theme",
    },
    languages: {
      ja: "Japanese",
      en: "English",
    },
    themes: {
      auto: "Auto",
      light: "Light",
      dark: "Dark",
    },
    sections: {
      manualTag: "Manual",
      manual: "Quick Manual",
      inputTag: "Input",
      project: "Project Information",
      conditionsTag: "Conditions",
      conditions: "Groundwater and Screening Conditions",
      layersTag: "Layers",
      layers: "Layer Input Table",
      nValuesTag: "N-Values",
      nValues: "N-Value Input Table",
      runTag: "Run",
      run: "Analysis and Export",
      summaryTag: "Summary",
      precheck: "Pre-analysis Check",
      warningsTag: "Warnings",
      warnings: "Warnings and Engineer Review Items",
      visualizationTag: "Visualization",
      stratigraphy: "Stratigraphy",
      nChart: "N-Value Depth Profile",
      resultsTag: "Results",
      resultTable: "Analysis Model Table",
      narrativeTag: "Narrative",
      aiResponse: "AI Response Template",
      jsonTag: "JSON",
      modelOutput: "Model Output",
      reportTag: "Report",
      reportDraft: "Draft Report",
    },
    fields: {
      projectName: "Project Name",
      siteName: "Site Name",
      boreholeId: "Borehole ID",
      groundElevation: "Ground Surface Elevation (m)",
      projectNote: "Note",
      groundwaterLevel: "Groundwater Level GL-m",
      waterLevelBasis: "Water Level Basis",
      observationDate: "Observation Date",
      seasonalConsideration: "Seasonal Variation Considered",
      calculationMethod: "Calculation Method",
      nThreshold: "N-Value Threshold for Candidates",
      designHorizontalCoefficient: "Design Horizontal Coefficient",
      maxAcceleration: "Peak Acceleration (gal)",
      magnitude: "Magnitude",
      regionalFactor: "Regional Factor",
      groundType: "Ground Type",
      assumptionNote: "User Assumption",
    },
    placeholders: {
      projectName: "e.g. liquefaction_model_project",
      siteName: "e.g. Coastal reclaimed area",
      boreholeId: "e.g. BH-1",
      waterLevelBasis: "e.g. user_input / observation well / borehole water level",
      optional: "Optional",
      assumptionNote:
        "Only describe assumed values here. They must not be treated as final design values.",
      layerId: "L1",
      soilName: "e.g. sand",
      thickness: "1.50",
      unitWeight: "18.0",
      geologicalAge: "e.g. Alluvial",
      depth: "1.0",
      nValue: "5",
      rowNote: "Optional",
    },
    seasonal: {
      unchecked: "Unchecked",
      considered: "Considered",
      notConsidered: "Not considered",
    },
    special: {
      normal: "Normal",
      penetrationRefusal: "Penetration refusal",
      over50: "Over 50",
      boundaryValue: "Boundary value",
    },
    buttons: {
      loadSample: "Load Sample",
      addLayer: "Add Layer",
      addNValue: "Add N-Value",
      clear: "Clear Input",
      analyze: "Build Model",
      downloadJson: "Save JSON",
      downloadCsv: "Save CSV",
      copyPrompt: "Copy AI Prompt",
      copied: "Copied",
      copyFailed: "Copy failed",
      print: "Print Report",
      delete: "Delete",
    },
    table: {
      layerId: "Layer ID",
      soilName: "Soil",
      thickness: "Thickness (m)",
      unitWeight: "γ (kN/m³)",
      fc: "FC (%)",
      ip: "IP",
      d50: "D50 (mm)",
      d10: "D10 (mm)",
      geologicalAge: "Geological Age",
      note: "Note",
      depth: "Depth (m)",
      nValue: "N-Value",
      specialValue: "Special Value",
    },
    resultHeaders: {
      layer: "Layer",
      top: "Top",
      bottom: "Bottom",
      thickness: "Thickness",
      soil: "Soil",
      classification: "Class",
      saturation: "Saturation",
      repN: "Rep. N",
      minN: "Min N",
      totalStress: "σv",
      effectiveStress: "σ'v",
      candidate: "Candidate",
      status: "Status",
      missing: "Missing",
      note: "Note",
    },
    states: {
      precheckWaiting:
        "Run the model builder to see what can be generated and which required items are still missing.",
      stratigraphyWaiting: "The stratigraphy chart will appear after the model is built.",
      nChartWaiting: "The N-value profile will appear after the model is built.",
      resultWaiting: "No model has been built yet.",
      aiResponseWaiting: "The response template will appear after the input check runs.",
      reportWaiting: "The report draft will be generated after the model is built.",
    },
    manual: {
      cards: [
        {
          title: "1. Input Workflow",
          body:
            "Enter project information, groundwater settings, the layer table, and the N-value table. The minimum required inputs are layer thickness, soil type, unit weight, N-values, and groundwater level.",
          bullets: [
            "Layer thickness must be greater than zero.",
            "N-value depths are interpreted from GL.",
            "Any layer intersected by the groundwater level is automatically split.",
          ],
        },
        {
          title: "2. Reading the Output",
          body:
            "The result table lists depth ranges, saturation condition, representative N-value, total overburden, effective overburden, candidate screening, and missing inputs.",
          bullets: [
            "Candidate layers are shown with solid boundaries in the stratigraphy view.",
            "Non-candidate layers use dashed boundaries.",
            "Missing items required for formal evaluation are repeated in the warnings and AI response sections.",
          ],
        },
        {
          title: "3. Important Notes",
          body:
            "This app supports model preparation for liquefaction analysis. It does not replace final engineering judgment or design verification.",
          bullets: [
            "If FC, IP, D50, D10, or earthquake input is missing, formal FL / PL / H1 / Dcy computation is not executed.",
            "If assumptions are used, document them explicitly and keep engineer review as a required step.",
            "JSON and CSV exports are intended for downstream software input or report drafting.",
          ],
        },
      ],
    },
    messages: {
      noWarnings: "No additional warnings.",
      clearDone: "Inputs were cleared.",
      chartCandidateCaption: "Candidate layers use solid lines. Non-candidates use dashed lines.",
      groundwaterLine: "Groundwater GL-{depth}m",
      thresholdLabel: "Threshold N={value}",
      fixErrorsToRender: "Resolve input errors to render this panel.",
      jsonWaiting: '{"status":"waiting_for_input"}',
      missingItemsResolved: "The main required inputs are currently available.",
      candidateCount: "Candidate layers extracted: {count}",
      missingForFL: "Missing items for formal FL evaluation: {items}",
      candidateNone: "None",
      reportHeading: "Liquefaction Analysis Ground Model Output",
      reportInputHeading: "1. Input Conditions",
      reportLayerHeading: "2. Layer Configuration",
      reportNHeading: "3. N-Value Distribution",
      reportWaterHeading: "4. Saturation Split by Groundwater Level",
      reportCandidateHeading: "5. Liquefaction Screening Candidate Layers",
      reportMissingHeading: "6. Missing Data",
      reportWarningHeading: "7. Notes and Warnings",
      reportMaxDepthLabel: "Maximum analysis depth",
      reportNotEntered: "Not entered",
      reportEarthquakeLabel: "Earthquake loading",
      reportWaterSentence1:
        "Groundwater level was set at GL-{depth}m, and the zone below that depth was treated as saturated.",
      reportWaterSentence2: "Any layer intersected by groundwater was split for analysis.",
      reportEarthquakeReady: "Provided",
      reportEarthquakeMissing: "Missing",
      reportNoCandidate: "No candidate layers were extracted.",
      reportNoMissing:
        "No major missing inputs. Formal FL calculation logic is still outside the current initial version.",
      sectionStepLayerModel: "Layered ground model",
      sectionStepSaturationSplit: "Saturation split by groundwater level",
      sectionStepNAssignment: "Layer-wise N-value organization",
      sectionStepCandidateExtraction: "Liquefaction candidate extraction",
      aiChecked: "The input data has been checked.",
      aiAvailable: "The following model preparation steps can be performed.",
      aiPromptTitle:
        "You are an AI assistant for geotechnical liquefaction model preparation.",
      aiPromptIntro:
        "Using the following layer model, explain the liquefaction analysis model and identify missing data.",
      aiPromptMissingLabel: "Missing items",
      aiPromptMainInputsAvailable: "main inputs are available.",
      aiPromptAssumptionLabel: "Assumption",
      aiPromptNoAssumption: "Assumption: none",
      aiPromptSafe:
        "Do not declare the ground safe or non-liquefiable. Explicitly state engineer review items.",
      aiMissingLine:
        "However, the following items are still missing for formal FL evaluation.",
      aiMissingSatisfied:
        "The main inputs required for formal FL evaluation are available, but the initial app version does not yet implement the formal FL module.",
      aiAskInput:
        "Formal liquefaction evaluation requires FC, IP, D50, D10, and earthquake loading conditions.",
      aiAskChoice:
        "Would you like to enter those now, or keep this run at the preliminary candidate-layer extraction stage?",
      aiAssumptionPrefix:
        "The following values are assumptions and must not be treated as final design values.\n{note}\nDo not use them for final judgment without engineer review.",
      aiAttention: "Attention:",
      aiAttentionBody1:
        "This output is an automatically organized ground model based on the provided inputs.",
      aiAttentionBody2:
        "Formal design and evaluation still require the adopted standard, soil test results, groundwater setting, earthquake conditions, and engineer review.",
      precheckLine5: "5. JSON / CSV export",
      precheckFixErrors: "Input errors were found. Please correct the following items.",
      copyPromptFailed:
        "Copying to the clipboard failed. Check browser permissions or the runtime environment.",
    },
    errors: {
      groundwaterRequired: "Groundwater level must be entered as a number.",
      atLeastOneLayer: "At least one soil layer is required.",
      atLeastOneNValue: "At least one N-value entry is required.",
      layerIdRequired: "Layer row {row}: Layer ID is required.",
      soilRequired: "Layer row {row}: Soil name is required.",
      thicknessPositive: "Layer row {row}: Thickness must be greater than zero.",
      unitWeightRequired: "Layer row {row}: Unit weight is required.",
      nDepthRequired: "N-value row {row}: Depth must be a number greater than or equal to zero.",
      nRequired: "N-value row {row}: N-value is required.",
      nNegative: "N-value row {row}: Negative N-values are not allowed.",
    },
    warnings: {
      unitWeightRange:
        "Layer row {row}: Unit weight {value} kN/m³ should be reviewed.",
      mixedSoil:
        'Layer row {row}: Soil name "{soil}" mixes sand-like and clay-like notation.',
      nOver50:
        "N-value row {row}: N-value {value} exceeds 50. Confirm conversion or refusal handling.",
      groundwaterAbove:
        "Groundwater level is above GL 0. Confirm whether this should be treated as artesian or above-ground water level.",
      groundwaterAtSurface:
        "Groundwater level is exactly GL=0m. Confirm that surface water level is the intended setting.",
      groundwaterTooDeep:
        "Groundwater level is deeper than the final layer depth. Confirm before treating all layers as unsaturated.",
      insufficientLayerDepth:
        "The total layer thickness is shallower than the deepest N-value. Deeper layer data may be missing.",
      earthquakeMissing:
        "Earthquake loading conditions are missing, so formal FL evaluation cannot be executed.",
      missingFormalFL:
        "The following items are missing for formal FL evaluation: {items}.",
      missingFormalComputation:
        "Earthquake loading conditions are missing, so formal FL / PL / H1 / Dcy calculations were not executed.",
      autoResultDisclaimer:
        "This output is an automatically organized ground model based on the provided inputs. Final judgment must be performed by a geotechnical engineer or designer.",
    },
    notes: {
      nBoundary:
        "N-value at depth {depth}m lies on a layer boundary and should be reviewed for assignment.",
      nMissing: "N-value missing",
      splitLayer: "This is a sub-layer created by splitting at the groundwater level.",
      engineerReview: "Engineer review is required.",
    },
    reasons: {
      belowWater: "The layer is below groundwater or otherwise saturated.",
      candidateSoil:
        "The soil name corresponds to a sand-like or fill-related material that may liquefy.",
      withinDepth: "The layer is within GL-20 m.",
      nThreshold: "The representative N-value is at or below the configured threshold.",
      nMissingConservative:
        "N-values are missing, so the layer is kept as a conservative candidate.",
      tooDeep: "The layer is deeper than GL-20 m.",
      aboveWater: "The layer is above the groundwater level.",
      nonCandidateSoil: "The soil classification is not treated as a screening candidate soil.",
      nTooHigh: "The representative N-value exceeds the configured threshold.",
    },
    statuses: {
      possible: "Screening-ready",
      candidate: "Candidate layer",
      outside: "Outside candidate scope",
      review: "Engineer review required",
    },
    candidateLabel: {
      yes: "Candidate",
      no: "Not candidate",
    },
    saturation: {
      saturated: "Saturated",
      unsaturated: "Unsaturated",
    },
    missingItems: {
      fc: "FC",
      ip: "IP",
      d50: "D50",
      d10: "D10",
      earthquake_case: "Earthquake loading",
      n_values: "N-values",
    },
    soilClasses: {
      fine_sand: "Fine sand",
      medium_sand: "Medium sand",
      silty_sand: "Silty sand",
      sandy_silt: "Sandy silt",
      gravelly_sand: "Gravelly sand",
      sand: "Sand",
      silt: "Silt",
      clay: "Clay",
      fill: "Fill",
      embankment_fill: "Embankment fill",
      organic_soil: "Organic soil",
      humic_soil: "Humic soil",
      unknown: "Unclassified",
    },
  },
};

const SOIL_RULES = [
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

const dom = {};
const state = {
  language: "ja",
  theme: "auto",
  latestResult: null,
  hasRunAnalysis: false,
};

document.addEventListener("DOMContentLoaded", () => {
  bindDom();
  restorePreferences();
  applyTheme(state.theme);
  renderStaticText();
  attachEvents();
  const restored = restoreDraft();
  if (!restored) {
    applyDefaultFieldValues();
    initializeTables();
  }
  renderIdleState();
});

function bindDom() {
  dom.heroScopeList = document.querySelector("#heroScopeList");
  dom.manualContent = document.querySelector("#manualContent");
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
  dom.languageSwitcher = document.querySelector("#languageSwitcher");
  dom.themeSwitcher = document.querySelector("#themeSwitcher");
  dom.favicon = document.querySelector("#appFavicon");
  dom.metaDescription = document.querySelector('meta[name="description"]');
  dom.metaThemeColor = document.querySelector('meta[name="theme-color"]');
}

function attachEvents() {
  dom.addLayerButton.addEventListener("click", () => addLayerRow());
  dom.addNValueButton.addEventListener("click", () => addNValueRow());
  dom.loadSampleButton.addEventListener("click", () => loadSampleData());
  dom.clearButton.addEventListener("click", clearAllInputs);
  dom.analyzeButton.addEventListener("click", runAnalysis);
  dom.languageSwitcher.addEventListener("change", handleLanguageChange);
  dom.themeSwitcher.addEventListener("change", handleThemeChange);
  dom.downloadJsonButton.addEventListener("click", downloadJson);
  dom.downloadCsvButton.addEventListener("click", downloadCsv);
  dom.copyPromptButton.addEventListener("click", copyPrompt);
  dom.printButton.addEventListener("click", () => window.print());
  document.body.addEventListener("click", handleRowRemoval);
  document.body.addEventListener("input", debounce(() => persistDraft(), 120));
  document.body.addEventListener("change", debounce(() => persistDraft(), 120));
  systemThemeMedia.addEventListener("change", () => {
    if (state.theme === "auto") {
      applyTheme("auto");
      if (state.hasRunAnalysis) {
        runAnalysis();
      }
    }
  });
}

function handleLanguageChange(event) {
  state.language = event.target.value;
  persistPreferences();
  renderStaticText();
  if (state.hasRunAnalysis) {
    runAnalysis();
  } else {
    renderIdleState();
  }
}

function handleThemeChange(event) {
  state.theme = event.target.value;
  persistPreferences();
  applyTheme(state.theme);
  if (state.hasRunAnalysis) {
    runAnalysis();
  }
}

function restorePreferences() {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (!raw) {
      dom.languageSwitcher.value = "ja";
      dom.themeSwitcher.value = "auto";
      return;
    }
    const prefs = JSON.parse(raw);
    state.language = prefs.language || "ja";
    state.theme = prefs.theme || "auto";
  } catch (error) {
    console.error("Failed to restore preferences", error);
    state.language = "ja";
    state.theme = "auto";
  }
  dom.languageSwitcher.value = state.language;
  dom.themeSwitcher.value = state.theme;
}

function persistPreferences() {
  window.localStorage.setItem(
    PREF_KEY,
    JSON.stringify({
      language: state.language,
      theme: state.theme,
    })
  );
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const effectiveTheme = getEffectiveTheme(theme);
  document.documentElement.dataset.colorMode = effectiveTheme;
  dom.favicon.href = effectiveTheme === "dark" ? "./favicon-dark.svg" : "./favicon-light.svg";
  dom.metaThemeColor.setAttribute("content", effectiveTheme === "dark" ? "#111823" : "#efe5d7");
}

function getEffectiveTheme(theme) {
  if (theme === "dark" || theme === "light") {
    return theme;
  }
  return systemThemeMedia.matches ? "dark" : "light";
}

function renderStaticText() {
  const meta = tValue("meta");
  document.documentElement.lang = state.language;
  document.title = meta.title;
  dom.metaDescription.setAttribute("content", meta.description);

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
  });
  renderHeroScope();
  renderManual();
  localizeExistingRows();
  if (!state.hasRunAnalysis) {
    dom.copyPromptButton.textContent = t("buttons.copyPrompt");
  }
}

function renderHeroScope() {
  dom.heroScopeList.innerHTML = tValue("hero.scopeItems")
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
}

function renderManual() {
  dom.manualContent.innerHTML = tValue("manual.cards")
    .map(
      (card) => `
        <article class="manual-card">
          <h3>${escapeHtml(card.title)}</h3>
          <p>${escapeHtml(card.body)}</p>
          <ul>${card.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}</ul>
        </article>
      `
    )
    .join("");
}

function renderIdleState() {
  dom.precheckSummary.textContent = t("states.precheckWaiting");
  dom.warningList.innerHTML = `<div class="info-item">${escapeHtml(t("messages.noWarnings"))}</div>`;
  dom.resultTableBody.innerHTML = `<tr><td colspan="15" class="empty-cell">${escapeHtml(
    t("states.resultWaiting")
  )}</td></tr>`;
  dom.aiResponse.textContent = t("states.aiResponseWaiting");
  dom.jsonOutput.textContent = t("messages.jsonWaiting");
  dom.reportOutput.textContent = t("states.reportWaiting");
  dom.stratigraphyChart.innerHTML = `<p class="empty-state">${escapeHtml(
    t("states.stratigraphyWaiting")
  )}</p>`;
  dom.nValueChart.innerHTML = `<p class="empty-state">${escapeHtml(t("states.nChartWaiting"))}</p>`;
  setOutputButtons(false);
}

function initializeTables() {
  addLayerRow({ layer_id: "L1", soil_name: sampleSoil("sand"), thickness: 1.5, unit_weight: 18.0 });
  addLayerRow({ layer_id: "L2", soil_name: sampleSoil("sand"), thickness: 2.0, unit_weight: 18.5 });
  addNValueRow({ depth: 1.0, n: 5 });
  addNValueRow({ depth: 2.5, n: 8 });
}

function applyDefaultFieldValues() {
  setValue("projectName", "liquefaction_model_project");
  setValue("groundwaterLevel", "3.0");
  setValue("waterLevelBasis", "user_input");
  setValue("nThreshold", String(DEFAULT_N_THRESHOLD));
  setValue("calculationMethod", "PreliminaryScreeningOnly");
  setValue("seasonalConsideration", "unchecked");
}

function addLayerRow(values = {}) {
  const fragment = dom.layerRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
  localizeLayerRow(row);
  dom.layerTableBody.appendChild(row);
}

function addNValueRow(values = {}) {
  const fragment = dom.nValueRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector("tr");
  setRowValues(row, values);
  localizeNValueRow(row);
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

function localizeExistingRows() {
  dom.layerTableBody.querySelectorAll("tr").forEach((row) => localizeLayerRow(row));
  dom.nValueTableBody.querySelectorAll("tr").forEach((row) => localizeNValueRow(row));
}

function localizeLayerRow(row) {
  const placeholders = {
    layer_id: t("placeholders.layerId"),
    soil_name: t("placeholders.soilName"),
    thickness: t("placeholders.thickness"),
    unit_weight: t("placeholders.unitWeight"),
    fc: t("placeholders.optional"),
    ip: t("placeholders.optional"),
    d50: t("placeholders.optional"),
    d10: t("placeholders.optional"),
    geological_age: t("placeholders.geologicalAge"),
    note: t("placeholders.rowNote"),
  };
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (placeholders[key]) {
      input.setAttribute("placeholder", placeholders[key]);
    }
  });
  row.querySelector("[data-remove-row]").textContent = t("buttons.delete");
}

function localizeNValueRow(row) {
  const placeholders = {
    depth: t("placeholders.depth"),
    n: t("placeholders.nValue"),
    note: t("placeholders.rowNote"),
  };
  row.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.dataset.field;
    if (placeholders[key]) {
      input.setAttribute("placeholder", placeholders[key]);
    }
  });
  row.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  row.querySelector("[data-remove-row]").textContent = t("buttons.delete");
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
  return {
    project: {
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
    },
    layers: rowsToObjects(dom.layerTableBody),
    nValues: rowsToObjects(dom.nValueTableBody),
  };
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
  state.hasRunAnalysis = true;
  const data = collectFormData();
  const validation = validateInput(data);

  if (validation.errors.length > 0) {
    renderPrecheck(validation, null);
    renderWarnings(validation.errors, validation.warnings);
    dom.resultTableBody.innerHTML = `<tr><td colspan="15" class="empty-cell">${escapeHtml(
      t("messages.fixErrorsToRender")
    )}</td></tr>`;
    dom.aiResponse.textContent = [
      t("messages.aiChecked"),
      t("messages.precheckFixErrors"),
      ...validation.errors.map((error) => `- ${error}`),
    ].join("\n");
    dom.jsonOutput.textContent = JSON.stringify({ errors: validation.errors }, null, 2);
    dom.reportOutput.textContent = t("messages.fixErrorsToRender");
    dom.stratigraphyChart.innerHTML = `<p class="empty-state">${escapeHtml(
      t("messages.fixErrorsToRender")
    )}</p>`;
    dom.nValueChart.innerHTML = `<p class="empty-state">${escapeHtml(
      t("messages.fixErrorsToRender")
    )}</p>`;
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

function normalizeData(data) {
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

function normalizeSoil(soilName) {
  const match = SOIL_RULES.find((rule) => rule.pattern.test(soilName));
  if (match) {
    return match;
  }
  return { normalized: "unknown", candidate: false, review: true };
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

function splitLayersByGroundwater(layers, groundwaterLevel) {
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

function assignNValues(layers, nValues) {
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

function calculateStress(layers, groundwaterLevel) {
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

function buildLayerReasons(layer, isCandidate, withinDepth, saturated, nQualified) {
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

function buildOutputs(data, modeled, validationWarnings) {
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
    language: state.language,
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

function collectGlobalMissingItems(layers, project) {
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

function buildAiResponse(project, layers, missingItems, assumptionNote) {
  const candidates = layers.filter((layer) => layer.candidate);
  const candidateText =
    candidates.length > 0
      ? candidates
          .map(
            (layer) =>
              `${layer.layer_id}(${layer.soil_name}, ${layer.top_depth_m}-${layer.bottom_depth_m}m)`
          )
          .join(state.language === "ja" ? "、" : ", ")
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

function buildReportText(project, maxDepth, layers, missingItems, warnings) {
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

function buildAiPrompt(project, layers, missingItems, assumptionNote) {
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

function renderPrecheck(validation, result) {
  if (!result) {
    dom.precheckSummary.textContent = [
      t("messages.aiChecked"),
      t("messages.precheckFixErrors"),
      ...validation.errors.map((error) => `- ${error}`),
    ].join("\n");
    return;
  }

  const candidateCount = result.model.layers.filter((layer) => layer.candidate).length;
  const missingItems = collectGlobalMissingItems(result.model.layers, result.project);
  const lines = [
    t("messages.aiChecked"),
    t("messages.aiAvailable"),
    "1. " + sectionStep("layerModel"),
    "2. " + sectionStep("saturationSplit"),
    "3. " + sectionStep("nAssignment"),
    "4. " + sectionStep("candidateExtraction"),
    t("messages.precheckLine5"),
    "",
    t("messages.candidateCount", { count: candidateCount }),
  ];
  lines.push(
    missingItems.length > 0
      ? t("messages.missingForFL", { items: formatMissingItems(missingItems) })
      : t("messages.missingItemsResolved")
  );
  dom.precheckSummary.textContent = lines.join("\n");
}

function renderWarnings(errors, warnings) {
  const items = [];
  errors.forEach((message) => items.push({ kind: "warning", message }));
  warnings.forEach((message) => items.push({ kind: "info", message }));
  if (items.length === 0) {
    dom.warningList.innerHTML = `<div class="info-item">${escapeHtml(t("messages.noWarnings"))}</div>`;
    return;
  }
  dom.warningList.innerHTML = items
    .map(
      (item) =>
        `<div class="${item.kind === "warning" ? "warning-item" : "info-item"}">${escapeHtml(
          item.message
        )}</div>`
    )
    .join("");
}

function renderResultTable(layers) {
  dom.resultTableBody.innerHTML = layers
    .map((layer) => {
      const candidateChip = layer.candidate
        ? `<span class="status-chip candidate">${escapeHtml(t("candidateLabel.yes"))}</span>`
        : `<span class="status-chip outside">${escapeHtml(t("candidateLabel.no"))}</span>`;
      const statusClass =
        layer.liquefaction_screening_status === "possible"
          ? "ready"
          : layer.liquefaction_screening_status === "outside"
            ? "outside"
            : layer.liquefaction_screening_status === "candidate"
              ? "candidate"
              : "hold";

      return `
        <tr>
          <td>${escapeHtml(layer.layer_id)}</td>
          <td>${layer.top_depth_m.toFixed(2)}</td>
          <td>${layer.bottom_depth_m.toFixed(2)}</td>
          <td>${layer.thickness_m.toFixed(2)}</td>
          <td>${escapeHtml(layer.soil_name)}</td>
          <td>${escapeHtml(layer.soil_classification_label)}</td>
          <td>${escapeHtml(layer.saturation_label)}</td>
          <td>${formatMaybeNumber(layer.representative_n)}</td>
          <td>${formatMaybeNumber(layer.min_n)}</td>
          <td>${formatMaybeNumber(layer.total_overburden_kn_m2)}</td>
          <td>${formatMaybeNumber(layer.effective_overburden_kn_m2)}</td>
          <td>${candidateChip}</td>
          <td><span class="status-chip ${statusClass}">${escapeHtml(
            layer.liquefaction_screening_status_label
          )}</span></td>
          <td>${escapeHtml(layer.missing_items_labels.join(", ") || "-")}</td>
          <td>${escapeHtml(layer.notes.join(" / ") || "-")}</td>
        </tr>
      `;
    })
    .join("");
}

function renderStratigraphy(layers, maxDepth, groundwaterLevel) {
  const palette = chartPalette();
  const width = 540;
  const height = 560;
  const margin = { top: 30, right: 120, bottom: 26, left: 86 };
  const columnWidth = 116;
  const usableHeight = height - margin.top - margin.bottom;
  const scaleY = (depth) => margin.top + (depth / maxDepth) * usableHeight;

  const depthGuides = Array.from({ length: Math.floor(maxDepth) + 1 }, (_, value) => value)
    .map((value) => {
      const y = scaleY(value);
      return `
        <g>
          <line x1="${margin.left - 8}" y1="${y}" x2="${margin.left + columnWidth + 8}" y2="${y}" stroke="${palette.grid}" stroke-width="1"></line>
          <text x="${margin.left - 16}" y="${y + 4}" text-anchor="end" font-size="11" fill="${palette.muted}">${value}m</text>
        </g>
      `;
    })
    .join("");

  const blocks = layers
    .map((layer) => {
      const y = scaleY(layer.top_depth_m);
      const rectHeight = Math.max(10, scaleY(layer.bottom_depth_m) - y);
      const fill = SOIL_COLORS[layer.soil_classification] || SOIL_COLORS.unknown;
      const stroke = layer.candidate ? palette.candidateStroke : palette.label;
      const dash = layer.candidate ? "" : 'stroke-dasharray="4 3"';
      const label = `${layer.layer_id} ${layer.soil_name} ${layer.saturation_label}`;
      return `
        <g>
          <rect x="${margin.left}" y="${y}" width="${columnWidth}" height="${rectHeight}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5" ${dash}></rect>
          <text x="${margin.left + columnWidth + 18}" y="${y + rectHeight / 2}" dominant-baseline="middle" font-size="12" fill="${palette.text}">${escapeHtml(
            label
          )}</text>
        </g>
      `;
    })
    .join("");

  const groundwaterLine =
    Number.isFinite(groundwaterLevel) && groundwaterLevel >= 0 && groundwaterLevel <= maxDepth
      ? `
        <line x1="${margin.left - 18}" y1="${scaleY(groundwaterLevel)}" x2="${margin.left + columnWidth + 18}" y2="${scaleY(
          groundwaterLevel
        )}" stroke="${palette.water}" stroke-width="3"></line>
        <text x="${margin.left + columnWidth + 28}" y="${scaleY(groundwaterLevel) - 8}" fill="${palette.water}" font-size="12">${escapeHtml(
          t("messages.groundwaterLine", { depth: groundwaterLevel })
        )}</text>
      `
      : "";

  dom.stratigraphyChart.innerHTML = `
    <svg class="stratigraphy-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(
      t("sections.stratigraphy")
    )}">
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="${palette.bg}"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="${palette.text}">${escapeHtml(t("sections.stratigraphy"))}</text>
      <text x="${margin.left}" y="${height - 8}" font-size="12" fill="${palette.muted}">${escapeHtml(
        t("messages.chartCandidateCaption")
      )}</text>
      ${depthGuides}
      ${blocks}
      ${groundwaterLine}
    </svg>
  `;
}

function renderNValueChart(nValues, maxDepth, threshold) {
  const palette = chartPalette();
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
          <line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" stroke="${palette.grid}" stroke-width="1"></line>
          <text x="${margin.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="${palette.muted}">${value}m</text>
        </g>
      `;
    })
    .join("");

  const xGuides = Array.from({ length: Math.floor(maxN / 5) + 1 }, (_, value) => value * 5)
    .map((value) => {
      const x = scaleX(value);
      return `
        <g>
          <line x1="${x}" y1="${margin.top}" x2="${x}" y2="${height - margin.bottom}" stroke="${palette.gridSoft}" stroke-width="1"></line>
          <text x="${x}" y="${height - margin.bottom + 20}" text-anchor="middle" font-size="11" fill="${palette.muted}">${value}</text>
        </g>
      `;
    })
    .join("");

  const points = nValues.map((entry) => `${scaleX(entry.n)},${scaleY(entry.depth)}`).join(" ");
  const circles = nValues
    .map((entry) => {
      const fill = entry.n > threshold ? palette.candidateStroke : palette.water;
      return `
        <g>
          <circle cx="${scaleX(entry.n)}" cy="${scaleY(entry.depth)}" r="5.5" fill="${fill}"></circle>
          <text x="${scaleX(entry.n) + 8}" y="${scaleY(entry.depth) - 8}" font-size="11" fill="${palette.text}">N=${entry.n}</text>
        </g>
      `;
    })
    .join("");

  dom.nValueChart.innerHTML = `
    <svg class="nvalue-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(
      t("sections.nChart")
    )}">
      <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="${palette.bg}"></rect>
      <text x="${margin.left}" y="18" font-size="15" fill="${palette.text}">${escapeHtml(t("sections.nChart"))}</text>
      ${depthGuides}
      ${xGuides}
      <line x1="${scaleX(threshold)}" y1="${margin.top}" x2="${scaleX(threshold)}" y2="${height - margin.bottom}" stroke="${palette.threshold}" stroke-width="3" stroke-dasharray="6 4"></line>
      <text x="${scaleX(threshold) + 8}" y="${margin.top + 16}" font-size="11" fill="${palette.threshold}">${escapeHtml(
        t("messages.thresholdLabel", { value: threshold })
      )}</text>
      <polyline fill="none" stroke="${palette.water}" stroke-width="2.5" points="${points}"></polyline>
      ${circles}
      <text x="${width / 2}" y="${height - 8}" text-anchor="middle" font-size="12" fill="${palette.muted}">${escapeHtml(
        t("table.nValue")
      )}</text>
    </svg>
  `;
}

function chartPalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    bg: styles.getPropertyValue("--chart-bg").trim(),
    grid: styles.getPropertyValue("--chart-grid").trim(),
    gridSoft: styles.getPropertyValue("--chart-grid-soft").trim(),
    text: styles.getPropertyValue("--chart-text").trim(),
    muted: styles.getPropertyValue("--chart-muted").trim(),
    water: styles.getPropertyValue("--water-line").trim(),
    threshold: styles.getPropertyValue("--chart-threshold").trim(),
    label: styles.getPropertyValue("--chart-text").trim(),
    candidateStroke: styles.getPropertyValue("--earth").trim(),
  };
}

function persistDraft() {
  window.localStorage.setItem(
    DRAFT_KEY,
    JSON.stringify({
      ...collectPlainFields(),
      layers: rowsToObjects(dom.layerTableBody),
      nValues: rowsToObjects(dom.nValueTableBody),
    })
  );
}

function restoreDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return false;
    }
    const draft = JSON.parse(raw);
    applyDefaultFieldValues();
    Object.entries(draft).forEach(([key, value]) => {
      const element = document.querySelector(`#${key}`);
      if (element && typeof value !== "object") {
        element.value = value ?? "";
      }
    });
    dom.layerTableBody.innerHTML = "";
    dom.nValueTableBody.innerHTML = "";
    if (draft.layers?.length) {
      draft.layers.forEach((layer) => addLayerRow(layer));
    } else {
      initializeTables();
    }
    if (draft.nValues?.length) {
      draft.nValues.forEach((entry) => addNValueRow(entry));
    }
    return true;
  } catch (error) {
    console.error("Failed to restore draft", error);
    return false;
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
  window.localStorage.removeItem(DRAFT_KEY);
  document.querySelectorAll("input").forEach((input) => {
    if (input.type !== "button") {
      input.value = "";
    }
  });
  document.querySelectorAll("select").forEach((select) => {
    if (!select.dataset.persistent) {
      select.selectedIndex = 0;
    }
  });
  dom.layerTableBody.innerHTML = "";
  dom.nValueTableBody.innerHTML = "";
  applyDefaultFieldValues();
  initializeTables();
  renderIdleState();
  dom.precheckSummary.textContent = t("messages.clearDone");
  state.latestResult = null;
  state.hasRunAnalysis = false;
}

function loadSampleData() {
  window.localStorage.removeItem(DRAFT_KEY);
  const sample = getSampleData();
  Object.entries(sample).forEach(([key, value]) => {
    const element = document.querySelector(`#${key}`);
    if (element && typeof value !== "object") {
      element.value = value;
    }
  });
  dom.layerTableBody.innerHTML = "";
  sample.layers.forEach((layer) => addLayerRow(layer));
  dom.nValueTableBody.innerHTML = "";
  sample.nValues.forEach((entry) => addNValueRow(entry));
  persistDraft();
}

function getSampleData() {
  if (state.language === "en") {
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

function downloadJson() {
  if (!state.latestResult) {
    return;
  }
  downloadFile(
    `${state.latestResult.project.project_name || "liquefaction-model"}.json`,
    `${state.latestResult.jsonText}\n`,
    "application/json"
  );
}

function downloadCsv() {
  if (!state.latestResult) {
    return;
  }
  downloadFile(
    `${state.latestResult.project.project_name || "liquefaction-model"}.csv`,
    state.latestResult.csvText,
    "text/csv;charset=utf-8"
  );
}

async function copyPrompt() {
  if (!state.latestResult) {
    return;
  }
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(state.latestResult.aiPrompt);
    dom.copyPromptButton.textContent = t("buttons.copied");
  } catch (error) {
    console.error("Failed to copy AI prompt", error);
    dom.copyPromptButton.textContent = t("buttons.copyFailed");
    window.alert(t("messages.copyPromptFailed"));
  } finally {
    window.setTimeout(() => {
      dom.copyPromptButton.textContent = t("buttons.copyPrompt");
    }, 1600);
  }
}

function setOutputButtons(enabled) {
  dom.downloadJsonButton.disabled = !enabled;
  dom.downloadCsvButton.disabled = !enabled;
  dom.copyPromptButton.disabled = !enabled;
  dom.printButton.disabled = !enabled;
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

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function sectionStep(kind) {
  const steps = {
    layerModel: t("messages.sectionStepLayerModel"),
    saturationSplit: t("messages.sectionStepSaturationSplit"),
    nAssignment: t("messages.sectionStepNAssignment"),
    candidateExtraction: t("messages.sectionStepCandidateExtraction"),
  };
  return steps[kind];
}

function localizeMissingItem(code) {
  const value = tValue(`missingItems.${code}`);
  return typeof value === "string" ? value : code;
}

function formatMissingItems(codes) {
  return codes.map(localizeMissingItem).join(state.language === "ja" ? "、" : ", ");
}

function localizeMessageObject(message) {
  return t(message.key, message.params || {});
}

function containsSandAndClay(value) {
  return /(砂|sand)/i.test(value) && /(粘|clay)/i.test(value);
}

function sampleSoil(kind) {
  if (state.language === "en") {
    return kind;
  }
  if (kind === "sand") {
    return "砂";
  }
  return kind;
}

function valueOf(id) {
  return document.querySelector(`#${id}`)?.value.trim() ?? "";
}

function setValue(id, value) {
  const element = document.querySelector(`#${id}`);
  if (element) {
    element.value = value;
  }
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

function t(key, params = {}) {
  const value = tValue(key);
  if (typeof value !== "string") {
    return key;
  }
  return value.replace(/\{(\w+)\}/g, (_, token) => String(params[token] ?? ""));
}

function tValue(key) {
  const dictionary = TRANSLATIONS[state.language] || TRANSLATIONS.ja;
  return key.split(".").reduce((current, segment) => current?.[segment], dictionary);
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
