import { TRANSLATIONS } from "./translations.js";

let language = "ja";

export function getLanguage() {
  return language;
}

export function setLanguage(value) {
  language = TRANSLATIONS[value] ? value : "ja";
}

export function t(key, params = {}) {
  const value = tValue(key);
  if (typeof value !== "string") {
    return key;
  }
  return value.replace(/\{(\w+)\}/g, (_, token) => String(params[token] ?? ""));
}

export function tValue(key) {
  const dictionary = TRANSLATIONS[language] || TRANSLATIONS.ja;
  return key.split(".").reduce((current, segment) => current?.[segment], dictionary);
}

export function localizeMissingItem(code) {
  const value = tValue(`missingItems.${code}`);
  return typeof value === "string" ? value : code;
}

export function formatMissingItems(codes) {
  return codes.map(localizeMissingItem).join(language === "ja" ? "、" : ", ");
}

export function localizeMessageObject(message) {
  return t(message.key, message.params || {});
}

export function sectionStep(kind) {
  const steps = {
    layerModel: t("messages.sectionStepLayerModel"),
    saturationSplit: t("messages.sectionStepSaturationSplit"),
    nAssignment: t("messages.sectionStepNAssignment"),
    candidateExtraction: t("messages.sectionStepCandidateExtraction"),
  };
  return steps[kind];
}
