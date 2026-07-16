function resolveStorage(storage) {
  return typeof storage === "function" ? storage() : storage;
}

export const MAX_DRAFT_ROWS = 500;
export const MAX_DRAFT_VALUE_LENGTH = 10_000;

export function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

export function readJsonStorage(storage, key) {
  const result = readJsonStorageResult(storage, key);
  return result.status === "ok" ? result.value : null;
}

export function readJsonStorageResult(storage, key) {
  try {
    const target = resolveStorage(storage);
    if (!target || typeof target.getItem !== "function") {
      return { status: "unavailable", value: null };
    }
    const raw = target.getItem(key);
    if (raw === null) {
      return { status: "missing", value: null };
    }
    try {
      return { status: "ok", value: JSON.parse(raw) };
    } catch {
      return { status: "malformed", value: null };
    }
  } catch {
    return { status: "unavailable", value: null };
  }
}

export function writeJsonStorage(storage, key, value) {
  try {
    const target = resolveStorage(storage);
    if (!target || typeof target.setItem !== "function") {
      return false;
    }
    target.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorageItem(storage, key) {
  try {
    const target = resolveStorage(storage);
    if (!target || typeof target.removeItem !== "function") {
      return false;
    }
    target.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function isValidDraftStorage(
  draft,
  { plainFieldIds = [], layerFieldKeys = [], nValueFieldKeys = [] } = {}
) {
  if (
    !isPlainObject(draft) ||
    !Array.isArray(plainFieldIds) ||
    !Array.isArray(layerFieldKeys) ||
    !Array.isArray(nValueFieldKeys) ||
    !Array.isArray(draft.layers) ||
    !Array.isArray(draft.nValues)
  ) {
    return false;
  }
  if (draft.layers.length > MAX_DRAFT_ROWS || draft.nValues.length > MAX_DRAFT_ROWS) {
    return false;
  }
  if (!draft.layers.every((row) => isValidDraftRow(row, layerFieldKeys))) {
    return false;
  }
  if (!draft.nValues.every((row) => isValidDraftRow(row, nValueFieldKeys))) {
    return false;
  }
  return plainFieldIds.every(
    (key) =>
      !Object.hasOwn(draft, key) ||
      (typeof draft[key] === "string" && draft[key].length <= MAX_DRAFT_VALUE_LENGTH)
  );
}

function isValidDraftRow(row, allowedFields) {
  return (
    isPlainObject(row) &&
    Object.entries(row).every(
      ([key, value]) =>
        allowedFields.includes(key) &&
        typeof value === "string" &&
        value.length <= MAX_DRAFT_VALUE_LENGTH
    )
  );
}
