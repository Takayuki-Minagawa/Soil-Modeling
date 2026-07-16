export const TRANSLATIONS = {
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
        "層厚、土質、単位体積重量、N値、地下水位から、液状化解析や判定準備に使える一次元地盤モデルを整理します。予備チェックリスト上の未入力項目と技術者確認事項を明示しますが、正式評価の要件は採用基準・対象条件により異なります。",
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
    accessibility: {
      layerTableCaption: "地層入力項目",
      nValueTableCaption: "N値入力項目",
      resultTableCaption: "予備スクリーニング結果",
      layerField: "地層入力 {row} 行目、{field}",
      nValueField: "N値入力 {row} 行目、{field}",
      removeLayer: "地層 {target}（{row} 行目）を削除",
      removeNValue: "N値 {target}（{row} 行目）を削除",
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
      calculationMethod: "参照基準（現行スクリーニング計算には未適用）",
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
      replaceDraft: "保存済み下書きを現在の入力で置換",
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
      center: "中心深度",
      thickness: "層厚",
      soil: "土質",
      classification: "分類",
      saturation: "水位区分",
      repN: "代表N",
      minN: "最小N",
      totalStress: "σv (kPa)",
      porePressure: "u (kPa)",
      effectiveStress: "σ'v (kPa)",
      candidate: "予備候補",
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
      resultsStale: "入力が変更されました。表示中の結果は古いため、モデルを再作成してください。",
      draftLimit:
        "下書きが保存上限（各テーブル最大 {maxRows} 行、各入力最大 {maxLength} 文字）を超えたため保存できません。入力を減らしてください。",
      draftStatus:
        "下書きを保存できませんでした。ブラウザの保存領域または設定を確認してください。",
      draftRestoreBlocked:
        "保存済み下書きが破損しているか現行の上限を超えているため、自動復元と自動上書きを停止しました。内容を確認し、必要なら現在の入力で明示的に置き換えてください。",
      draftReplaced:
        "保存済み下書きを現在の入力で置き換え、自動保存を再開しました。入力を変更した場合はモデルを再作成してください。",
      analysisStaleAnnouncement: "入力が変わりました。解析結果を再作成してください。",
      analysisCompleteAnnouncement: "モデル作成が完了しました。",
      analysisErrorAnnouncement: "入力エラーがあります。解析前チェックを確認してください。",
    },
    manual: {
      cards: [
        {
          title: "1. 入力の流れ",
          body:
            "まずプロジェクト情報、地下水位、地層テーブル、N値テーブルを入力します。最低限必要なのは層厚、土質、単位体積重量、N値、地下水位です。",
          bullets: [
            "層厚は0.01 m以上の値を入力してください。",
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
            "予備チェックリスト上の未入力項目は警告欄とAI応答欄に再掲されます。正式評価の要件は採用基準・対象条件により異なります。",
          ],
        },
        {
          title: "3. 注意事項",
          body:
            "このアプリは液状化解析用のモデル整理を支援するもので、最終的な設計判断を自動化するものではありません。",
          bullets: [
            "現行版は正式なFL/PL/H1/Dcy計算を行いません。FC、IP、D50、D10、地震動強度は予備チェックリスト項目として整理しますが、正式評価の要件は採用基準・対象条件により異なります。",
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
      missingItemsResolved:
        "予備チェックリスト上の未入力項目はありません。正式評価要件の充足を示すものではありません。",
      candidateCount: "抽出候補層数: {count} 層",
      missingForFL:
        "予備チェックリスト上の未入力項目: {items}（正式評価要件は採用基準・対象条件により異なり、正式計算は未実装）",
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
        "予備チェックリスト上の未入力項目なし。正式評価要件は採用基準・対象条件により異なり、正式FL計算モジュールは未実装です。",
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
      aiPromptMainInputsAvailable:
        "予備チェックリスト上の未入力項目なし（正式評価要件の充足を意味しません）。",
      aiPromptAssumptionLabel: "仮定",
      aiPromptNoAssumption: "仮定: なし",
      aiPromptSafe: "安全・非液状化を断定せず、技術者確認事項を明示してください。",
      aiMissingLine:
        "予備チェックリスト上、次の項目が未入力です。正式評価要件は採用基準・対象条件により異なり、正式FL計算は未実装です。",
      aiMissingSatisfied:
        "予備チェックリスト上の未入力項目はありません。正式評価要件は採用基準・対象条件により異なり、初期版では正式FL計算モジュールは未実装です。",
      aiAskInput:
        "FC、IP、D50、D10、地震動条件は、このアプリの予備チェックリスト項目です。正式評価に必要な項目・補正・組合せは採用基準・対象条件により異なります。",
      aiAskChoice:
        "予備チェックリスト上の未入力項目を後続検討用に追加しますか。\n追加後も本アプリの出力範囲は予備候補層の抽出までです。",
      aiAssumptionPrefix:
        "以下は仮定値であり、設計用の確定値ではありません。\n{note}\n技術者確認なしに最終判定へ使用しないでください。",
      aiAttention: "注意：",
      aiAttentionBody1:
        "この結果は入力データに基づく液状化解析用モデルの自動整理結果です。",
      aiAttentionBody2:
        "正式な設計・評価の要件は採用基準・対象条件により異なります。該当する土質試験結果、地下水位設定、地震動条件を確認し、技術者が判断してください。",
      precheckLine5: "5. JSON / CSV 出力",
      precheckFixErrors: "入力エラーがあるため、以下を修正してください。",
      copyPromptFailed:
        "クリップボードへのコピーに失敗しました。ブラウザの権限または実行環境を確認してください。",
    },
    errors: {
      groundwaterRequired: "地下水位は数値で入力してください。",
      groundwaterNonNegative:
        "地下水位は0以上で入力してください。地表面より上の水位は現行モデルの対象外です。",
      atLeastOneLayer: "少なくとも1層以上の地層入力が必要です。",
      atLeastOneNValue: "少なくとも1件以上のN値入力が必要です。",
      layerIdRequired: "地層入力 {row} 行目: 層番号は必須です。",
      soilRequired: "地層入力 {row} 行目: 土質は必須です。",
      thicknessPositive:
        "地層入力 {row} 行目: 層厚は0より大きい値を入力してください。",
      thicknessMinimum:
        "地層入力 {row} 行目: 層厚は {min} m 以上で入力してください。",
      unitWeightRequired:
        "地層入力 {row} 行目: 単位体積重量は必須です。",
      unitWeightPositive:
        "地層入力 {row} 行目: 単位体積重量は0より大きい値を入力してください。",
      saturatedUnitWeightAboveWater:
        "地層入力 {row} 行目: 地下水位以深で用いる単位体積重量 {value} kN/m³ は、入力整合チェックの下限 {min} kN/m³ を超える値にしてください。入力値と単位を確認してください。この確認は正式な物性判定ではありません。",
      fcRange: "地層入力 {row} 行目: FCは0以上100以下で入力してください。",
      ipNonNegative: "地層入力 {row} 行目: IPに負値は使用できません。",
      d50Positive: "地層入力 {row} 行目: D50は0より大きい値を入力してください。",
      d10Positive: "地層入力 {row} 行目: D10は0より大きい値を入力してください。",
      d10NotGreaterThanD50:
        "地層入力 {row} 行目: D10はD50以下で入力してください。",
      nThresholdPositive: "候補層のN値閾値は0より大きい値を入力してください。",
      duplicateLayerId:
        '層番号 "{id}" が重複しています。各層に一意の層番号を設定してください。',
      designHorizontalCoefficientPositive:
        "設計水平震度は0より大きい値を入力してください。",
      maxAccelerationPositive: "最大加速度は0より大きい値を入力してください。",
      magnitudePositive: "マグニチュードは0より大きい値を入力してください。",
      regionalFactorPositive: "地域係数は0より大きい値を入力してください。",
      designHorizontalCoefficientRange: "設計水平震度は0.01以上1以下で入力してください。",
      maxAccelerationRange: "最大加速度は1以上2000以下で入力してください。",
      magnitudeRange: "マグニチュードは0.1以上10以下で入力してください。",
      regionalFactorRange: "地域係数は0.01以上2以下で入力してください。",
      numericOverflow:
        "{field} が大きすぎるため、有限な計算結果を生成できません。桁数と単位を確認してください。",
      nDepthRequired:
        "N値入力 {row} 行目: 深度は0以上の数値を入力してください。",
      nRequired: "N値入力 {row} 行目: N値は必須です。",
      nNegative: "N値入力 {row} 行目: N値に負値は使用できません。",
      specialUnknown: "N値入力 {row} 行目: 特殊値「{special}」は未対応です。",
      over50Consistency:
        "N値入力 {row} 行目: 特殊値「50超」には50を超えるN値を入力してください。",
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
        "予備チェックリスト上の地震動強度が未入力です。正式評価の要件は採用基準・対象条件により異なり、本アプリは正式なFL判定を実行しません。",
      missingFormalFL:
        "予備チェックリスト上の未入力項目は {items} です。正式評価の要件は採用基準・対象条件により異なり、本アプリは正式なFL判定を実行しません。",
      missingFormalComputation:
        "予備チェックリスト上の地震動強度が未入力です。正式評価の要件は採用基準・対象条件により異なり、現行版にはFL/PL/H1/Dcyの正式計算モジュールを実装していません。",
      autoResultDisclaimer:
        "この結果は入力データに基づく液状化解析用モデルの自動整理結果です。最終判断は地盤技術者または設計者が行ってください。",
      calculationMethodNotApplied:
        "参照基準 {method} はメタデータとして保持しますが、現行の予備スクリーニング計算には適用していません。",
      nBoundaryExcluded:
        "層境界上のN値は重複集計を避けるため代表値統計から除外しています。帰属を技術者が確認してください。",
      specialNExcluded:
        "特殊N値（50超・貫入不能）が {count} 件あります。代表N値統計から除外し、原記録として保持します。",
      unassignedNValues:
        "地層範囲に割り当てられないN値が {count} 件あります。深度と地層範囲を確認してください。",
    },
    notes: {
      nBoundary: "N値深度 {depth}m は層境界に位置するため帰属確認が必要です。",
      nMissing: "N値不足",
      splitLayer: "地下水位で分割したサブレイヤーです。",
      splitGroundwater: "地下水位で分割したサブレイヤーです。",
      splitScreeningDepth: "予備スクリーニング上限深度で分割したサブレイヤーです。",
      specialNExcluded:
        "深度 {depth}m の特殊N値（{special}）は代表N値統計から除外しました。",
      unassignedNValue: "深度 {depth}m のN値は地層範囲外のため未割当です。",
      negativeEffectiveStress:
        "有効上載圧計算値が {value} kPa と負になりました。監査用に負値を保持しているため、入力条件の整合性を技術者が確認してください。この表示は正式な地盤挙動判定ではありません。",
      engineerReview: "技術者確認が必要です。",
    },
    reasons: {
      belowWater: "地下水位以深または飽和条件にある。",
      candidateSoil: "土質名が砂質土または埋土系として液状化候補に該当する。",
      withinDepth: "GL-20m以内に位置する。",
      nThreshold: "代表N値が設定閾値以下である。",
      nMissingConservative: "N値不足のため安全側に候補層として扱う。",
      tooDeep: "GL-20m以深である。",
      beyondScreeningDepth: "予備スクリーニング上限深度以深である。",
      aboveWater: "地下水位以浅である。",
      nonCandidateSoil: "土質分類が候補土に該当しない。",
      nTooHigh: "代表N値が設定閾値を超える。",
    },
    statuses: {
      possible: "予備チェックリスト上の未入力なし（正式判定ではありません）",
      candidate: "予備スクリーニング候補（予備チェックリスト上の未入力あり）",
      outside: "予備スクリーニング候補外",
      review: "予備スクリーニング要技術者確認",
    },
    candidateLabel: {
      yes: "予備候補",
      no: "予備候補外",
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
        "Organize a 1D ground model for liquefaction analysis or preliminary screening from layer thickness, soil type, unit weight, N-values, and groundwater level. The app identifies unentered items on its preliminary checklist and items requiring engineer review; formal evaluation requirements vary by the adopted standard and site conditions.",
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
    accessibility: {
      layerTableCaption: "Layer input fields",
      nValueTableCaption: "N-value input fields",
      resultTableCaption: "Preliminary screening results",
      layerField: "Layer input row {row}, {field}",
      nValueField: "N-value input row {row}, {field}",
      removeLayer: "Remove layer {target} (row {row})",
      removeNValue: "Remove N-value {target} (row {row})",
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
      calculationMethod: "Reference Standard (not applied by current screening logic)",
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
      replaceDraft: "Replace saved draft with current input",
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
      center: "Center depth",
      thickness: "Thickness",
      soil: "Soil",
      classification: "Class",
      saturation: "Saturation",
      repN: "Rep. N",
      minN: "Min N",
      totalStress: "σv (kPa)",
      porePressure: "u (kPa)",
      effectiveStress: "σ'v (kPa)",
      candidate: "Preliminary candidate",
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
      resultsStale:
        "Inputs have changed. The displayed results are stale; rebuild the model before using them.",
      draftLimit:
        "The draft exceeds the storage limit ({maxRows} rows per table and {maxLength} characters per input) and was not saved. Reduce the input size.",
      draftStatus:
        "The draft could not be saved. Check the browser's storage availability or settings.",
      draftRestoreBlocked:
        "The saved draft is malformed or exceeds the current limits, so automatic restore and overwrite are paused. Review the situation and explicitly replace it with the current input if appropriate.",
      draftReplaced:
        "The saved draft was replaced with the current input and automatic saving resumed. Rebuild the model after changing inputs.",
      analysisStaleAnnouncement: "Inputs changed. Rebuild the analysis results.",
      analysisCompleteAnnouncement: "Model build complete.",
      analysisErrorAnnouncement: "Input errors found. Review the pre-analysis checklist.",
    },
    manual: {
      cards: [
        {
          title: "1. Input Workflow",
          body:
            "Enter project information, groundwater settings, the layer table, and the N-value table. The minimum required inputs are layer thickness, soil type, unit weight, N-values, and groundwater level.",
          bullets: [
            "Layer thickness must be at least 0.01 m.",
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
            "Unentered items on the preliminary checklist are repeated in the warnings and AI response sections. Formal evaluation requirements vary by the adopted standard and site conditions.",
          ],
        },
        {
          title: "3. Important Notes",
          body:
            "This app supports model preparation for liquefaction analysis. It does not replace final engineering judgment or design verification.",
          bullets: [
            "The current version never performs formal FL / PL / H1 / Dcy calculations. FC, IP, D50, D10, and earthquake intensity are organized as preliminary checklist items; formal evaluation requirements vary by the adopted standard and site conditions.",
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
      missingItemsResolved:
        "No items are unentered on the preliminary checklist. This does not establish that formal evaluation requirements are satisfied.",
      candidateCount: "Candidate layers extracted: {count}",
      missingForFL:
        "Unentered items on the preliminary checklist: {items} (formal requirements vary by the adopted standard and site conditions, and formal calculation is not implemented)",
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
        "No unentered items on the preliminary checklist. Formal requirements vary by the adopted standard and site conditions, and formal FL calculation is not implemented.",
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
      aiPromptMainInputsAvailable:
        "no unentered items on the preliminary checklist (this does not establish that formal requirements are satisfied).",
      aiPromptAssumptionLabel: "Assumption",
      aiPromptNoAssumption: "Assumption: none",
      aiPromptSafe:
        "Do not declare the ground safe or non-liquefiable. Explicitly state engineer review items.",
      aiMissingLine:
        "The following items are unentered on the preliminary checklist. Formal requirements vary by the adopted standard and site conditions, and formal FL calculation is not implemented.",
      aiMissingSatisfied:
        "No items are unentered on the preliminary checklist. Formal evaluation requirements vary by the adopted standard and site conditions, and the initial app version does not implement the formal FL module.",
      aiAskInput:
        "FC, IP, D50, D10, and earthquake loading conditions are items on this app's preliminary checklist. The items, corrections, and combinations required for formal evaluation vary by the adopted standard and site conditions.",
      aiAskChoice:
        "Would you like to add the unentered preliminary checklist items for downstream review? Even with them, this app remains limited to preliminary candidate-layer extraction.",
      aiAssumptionPrefix:
        "The following values are assumptions and must not be treated as final design values.\n{note}\nDo not use them for final judgment without engineer review.",
      aiAttention: "Attention:",
      aiAttentionBody1:
        "This output is an automatically organized ground model based on the provided inputs.",
      aiAttentionBody2:
        "Formal design and evaluation requirements vary by the adopted standard and site conditions. Review the applicable soil test results, groundwater setting, and earthquake conditions, and obtain engineer judgment.",
      precheckLine5: "5. JSON / CSV export",
      precheckFixErrors: "Input errors were found. Please correct the following items.",
      copyPromptFailed:
        "Copying to the clipboard failed. Check browser permissions or the runtime environment.",
    },
    errors: {
      groundwaterRequired: "Groundwater level must be entered as a number.",
      groundwaterNonNegative:
        "Groundwater level must be 0 or greater. Water above ground level is outside the current model scope.",
      atLeastOneLayer: "At least one soil layer is required.",
      atLeastOneNValue: "At least one N-value entry is required.",
      layerIdRequired: "Layer row {row}: Layer ID is required.",
      soilRequired: "Layer row {row}: Soil name is required.",
      thicknessPositive: "Layer row {row}: Thickness must be greater than zero.",
      thicknessMinimum: "Layer row {row}: Thickness must be at least {min} m.",
      unitWeightRequired: "Layer row {row}: Unit weight is required.",
      unitWeightPositive: "Layer row {row}: Unit weight must be greater than zero.",
      saturatedUnitWeightAboveWater:
        "Layer row {row}: The unit weight {value} kN/m³ used below groundwater must exceed the input-consistency threshold of {min} kN/m³. Check the value and units; this is not a formal material-property determination.",
      fcRange: "Layer row {row}: FC must be between 0 and 100 inclusive.",
      ipNonNegative: "Layer row {row}: IP must not be negative.",
      d50Positive: "Layer row {row}: D50 must be greater than zero.",
      d10Positive: "Layer row {row}: D10 must be greater than zero.",
      d10NotGreaterThanD50: "Layer row {row}: D10 must not be greater than D50.",
      nThresholdPositive: "The candidate-layer N-value threshold must be greater than zero.",
      duplicateLayerId:
        'Layer ID "{id}" is duplicated. Assign a distinct ID to every layer.',
      designHorizontalCoefficientPositive:
        "The design horizontal coefficient must be greater than zero.",
      maxAccelerationPositive: "Peak acceleration must be greater than zero.",
      magnitudePositive: "Magnitude must be greater than zero.",
      regionalFactorPositive: "The regional factor must be greater than zero.",
      designHorizontalCoefficientRange:
        "The design horizontal coefficient must be between 0.01 and 1 inclusive.",
      maxAccelerationRange: "Peak acceleration must be between 1 and 2000 inclusive.",
      magnitudeRange: "Magnitude must be between 0.1 and 10 inclusive.",
      regionalFactorRange: "The regional factor must be between 0.01 and 2 inclusive.",
      numericOverflow:
        "{field} is too large to produce finite calculation results. Check its magnitude and units.",
      nDepthRequired: "N-value row {row}: Depth must be a number greater than or equal to zero.",
      nRequired: "N-value row {row}: N-value is required.",
      nNegative: "N-value row {row}: Negative N-values are not allowed.",
      specialUnknown: 'N-value row {row}: Special value "{special}" is not supported.',
      over50Consistency:
        'N-value row {row}: The special value "Over 50" requires an N-value greater than 50.',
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
        "Earthquake intensity is unentered on the preliminary checklist. Formal requirements vary by the adopted standard and site conditions, and this app does not perform formal FL evaluation.",
      missingFormalFL:
        "The following items are unentered on the preliminary checklist: {items}. Formal requirements vary by the adopted standard and site conditions, and this app does not perform formal FL evaluation.",
      missingFormalComputation:
        "Earthquake intensity is unentered on the preliminary checklist. Formal requirements vary by the adopted standard and site conditions, and the current version does not implement formal FL / PL / H1 / Dcy calculations.",
      autoResultDisclaimer:
        "This output is an automatically organized ground model based on the provided inputs. Final judgment must be performed by a geotechnical engineer or designer.",
      calculationMethodNotApplied:
        "Reference standard {method} is retained as metadata but is not applied by the current preliminary screening calculation.",
      nBoundaryExcluded:
        "N-values on layer boundaries are excluded from representative statistics to avoid duplicate counting. An engineer must confirm their assignment.",
      specialNExcluded:
        "There are {count} special N-values (over 50 or penetration refusal). They are excluded from representative N-value statistics and retained as source records.",
      unassignedNValues:
        "There are {count} N-values outside all layer ranges. Review their depths and the layer ranges.",
    },
    notes: {
      nBoundary:
        "N-value at depth {depth}m lies on a layer boundary and should be reviewed for assignment.",
      nMissing: "N-value missing",
      splitLayer: "This is a sub-layer created by splitting at the groundwater level.",
      splitGroundwater: "This is a sub-layer created by splitting at the groundwater level.",
      splitScreeningDepth:
        "This is a sub-layer created at the preliminary screening depth limit.",
      specialNExcluded:
        "The special N-value ({special}) at depth {depth}m was excluded from representative N-value statistics.",
      unassignedNValue:
        "The N-value at depth {depth}m is outside all layer ranges and remains unassigned.",
      negativeEffectiveStress:
        "The effective overburden calculation is negative at {value} kPa. The negative value is retained for audit; an engineer should review input consistency. This display is not a formal determination of ground behavior.",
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
      beyondScreeningDepth: "The layer is below the preliminary screening depth limit.",
      aboveWater: "The layer is above the groundwater level.",
      nonCandidateSoil: "The soil classification is not treated as a screening candidate soil.",
      nTooHigh: "The representative N-value exceeds the configured threshold.",
    },
    statuses: {
      possible: "No unentered items on preliminary checklist (not a formal determination)",
      candidate: "Preliminary screening candidate (unentered checklist items)",
      outside: "Outside preliminary screening candidate scope",
      review: "Preliminary screening requires engineer review",
    },
    candidateLabel: {
      yes: "Preliminary candidate",
      no: "Not a preliminary candidate",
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
