/**
 * Utility for mode (majority) calculations
 */

/**
 * Calculate mode (most common value) from an array of values
 * @param values Array of values (e.g., SuccessLabel strings)
 * @param tieBreaker Optional deterministic tie-breaker. If omitted, string sort is used.
 * @returns The most common value, or null if array is empty or all values are nullish
 */
export function calculateMode<T>(
  values: (T | null | undefined)[],
  tieBreaker?: (a: T, b: T) => number,
): T | null {
  if (!values || values.length === 0) {
    return null;
  }

  // Filter out null/undefined
  const filtered = values.filter((v): v is T => v !== null && v !== undefined);

  if (filtered.length === 0) {
    return null;
  }

  // Count occurrences
  const counts = new Map<T, number>();
  for (const value of filtered) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  // Find highest frequency values first.
  let maxCount = 0;
  const topValues: T[] = [];

  for (const [value, count] of counts) {
    if (count > maxCount) {
      maxCount = count;
      topValues.length = 0;
      topValues.push(value);
      continue;
    }

    if (count === maxCount) {
      topValues.push(value);
    }
  }

  if (topValues.length === 0) {
    return null;
  }

  if (topValues.length === 1) {
    return topValues[0];
  }

  const stableTieBreaker = tieBreaker
    ? tieBreaker
    : (a: T, b: T) => String(a).localeCompare(String(b));

  return [...topValues].sort(stableTieBreaker)[0];
}
