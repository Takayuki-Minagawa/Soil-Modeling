export function decideDraftRestore({ readStatus, snapshotValid = false } = {}) {
  if (readStatus === "missing") {
    return "missing";
  }
  if (readStatus === "unavailable") {
    return "unavailable";
  }
  if (readStatus === "ok" && snapshotValid) {
    return "restore";
  }
  return "block";
}

export function decideDraftReplacement(
  { blocked, snapshotValid = false, writeSucceeded = false } = {}
) {
  if (!blocked) {
    return "not-blocked";
  }
  return snapshotValid && writeSucceeded ? "replaced" : "remain-blocked";
}
