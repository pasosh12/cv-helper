import releaseDates from "@/modules/constants/releaseDates/releaseDates.json";
import { calculateDateRange } from "./calculateDateRange";
import { convertMonthsToYears } from "./convertMonthsToYears";

// Tool name -> first public release, "YYYY-MM". The public "Release dates"
// sheet is the only source of truth once loaded: a tool removed or left
// without a date there is not checked at all. The bundled JSON is used only
// until the sheet loads, or if it can't be loaded.
// Spellings that normalize the same (e.g. "Ethers.js" / "ethers.js") keep the earliest date.
// Like normalizeString, but keeps "#" and "+": otherwise C, C# and C++ (or
// F and F#) all collapse into "c" and share one release date.
const toReleaseKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9#+]/g, "");

const buildReleaseDatesMap = (dates: Record<string, string | null>) => {
  const map = new Map<string, string>();
  Object.entries(dates).forEach(([name, date]) => {
    if (!date) return;
    const key = toReleaseKey(name);
    const existing = map.get(key);
    if (!existing || date < existing) map.set(key, date);
  });
  return map;
};

let releaseDatesByNormalizedName = buildReleaseDatesMap(
  releaseDates as Record<string, string | null>,
);

/** Replaces every release date with the ones read from the public sheet. */
export const setReleaseDates = (dates: Record<string, string>) => {
  releaseDatesByNormalizedName = buildReleaseDatesMap(dates);
};

export const getReleaseDate = (technologyName: string): string | undefined =>
  releaseDatesByNormalizedName.get(toReleaseKey(technologyName));

/**
 * Formula for the most years a CV can honestly claim with a tool:
 *
 *   allowedYears = max(1, floor((lastUsed - releaseDate) in months / 12))
 *
 * e.g. ChatGPT (released 2022-11) last used 2025-05 -> 30 months -> 2 years,
 * so "3 years" of ChatGPT is impossible. Never below 1, since the table
 * itself never shows less than 1 year.
 */
export const getAllowedYears = (releaseDate: string, lastUsedDate: string): number =>
  Math.max(1, Math.floor(Math.max(0, calculateDateRange(releaseDate, lastUsedDate)) / 12));

/** True when the years the table shows for `range` months exceed allowedYears. */
export const exceedsAllowedYears = (
  range: number,
  releaseDate: string,
  lastUsedDate: string,
): boolean => convertMonthsToYears(range) > getAllowedYears(releaseDate, lastUsedDate);
