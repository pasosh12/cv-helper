import { Employee } from "@/modules/constants";
import { areFirstNameAliases } from "./firstNameAliases";
import { getEmployeeNameVariants } from "./getEmployeeNameVariants";
import { levenshteinDistance } from "./levenshteinDistance";
import { MAX_SUGGESTION_DISTANCE_RATIO } from "./nameMatchingConstants";
import { normalizeString } from "./normalizeString";

// "Copy of " / "Копия " that Google Drive prepends to copied files (possibly
// several times). Not part of the name, so it's ignored when matching - but a
// file name carrying it still isn't the clean "Surname Name" form.
const COPY_PREFIX_REGEX = /^(?:\s*(?:copy\s+of|копия)\s+)+/i;

const stripCopyPrefix = (fileName: string): string => fileName.replace(COPY_PREFIX_REGEX, "");

export interface FileNameHrmMatch {
  /** The file name already starts with "Surname Name", as in the HRM export. */
  isMatch: boolean;
  /** "Surname Name" form to suggest instead, only set when isMatch is false. */
  recommendedFileName?: string;
}

export interface ClosestFileNameEmployee {
  employee: Employee;
  /** Summed Levenshtein distance of both tokens to the employee's names. */
  distance: number;
  /** The tokens were closest when read as "Surname Name". */
  isCorrectOrder: boolean;
  /** Whether the match is close enough to trust as the same person. */
  isCloseEnough: boolean;
  /**
   * The closest spelling wasn't the email one: the HRM-field spelling, or a
   * short form / other transliteration of the first name ("Vlad").
   */
  isAlternativeSpelling: boolean;
}

/**
 * Finds the HRM employee whose name is closest to the first two name-like
 * tokens of a file name, reading them in either order. Returns null when the
 * file name doesn't have two such tokens.
 */
export const findClosestEmployeeByFileName = (
  fileName: string,
  employeesList: Employee[],
): ClosestFileNameEmployee | null => {
  const baseName = stripCopyPrefix(fileName).replace(/\.[^.]+$/, "");
  const tokens = baseName.split(/[^a-zA-Zа-яА-ЯёЁ]+/).filter(Boolean);

  if (tokens.length < 2) {
    return null;
  }

  const [first, second] = tokens;
  const normalizedFirst = normalizeString(first);
  const normalizedSecond = normalizeString(second);
  const tokensLength = normalizedFirst.length + normalizedSecond.length;

  let closestEmployee: Employee | undefined;
  let closestIsCorrectOrder = false;
  let closestIsAlternativeSpelling = false;
  let closestNameLength = 0;
  let closestDistance = Infinity;

  employeesList.forEach((employee) => {
    getEmployeeNameVariants(employee).forEach((variant) => {
      const normalizedFirstName = normalizeString(variant.firstName);
      const normalizedLastName = normalizeString(variant.lastName);

      // A short form or another transliteration of the first name ("Vlad"
      // for "Uladzislau") counts as the same name.
      const firstNameDistance = (token: string) =>
        areFirstNameAliases(token, normalizedFirstName)
          ? 0
          : levenshteinDistance(token, normalizedFirstName);

      // Tokens read as "Surname Name" (the expected order).
      const distanceAsSurnameFirst =
        levenshteinDistance(normalizedFirst, normalizedLastName) +
        firstNameDistance(normalizedSecond);

      // Tokens read as "Name Surname" (reversed).
      const distanceAsNameFirst =
        firstNameDistance(normalizedFirst) +
        levenshteinDistance(normalizedSecond, normalizedLastName);

      const distance = Math.min(distanceAsSurnameFirst, distanceAsNameFirst);
      const isCorrectOrder = distanceAsSurnameFirst <= distanceAsNameFirst;
      const isAlternativeSpelling =
        variant.isHrmSpelling ||
        areFirstNameAliases(
          isCorrectOrder ? normalizedSecond : normalizedFirst,
          normalizedFirstName,
        );

      // On a tie the email spelling wins over an HRM-field one - including
      // another employee's (e.g. an old HRM record left behind after a
      // surname change, whose stale spelling is someone's current email).
      const isBetterTie =
        distance === closestDistance && closestIsAlternativeSpelling && !isAlternativeSpelling;

      if (distance < closestDistance || isBetterTie) {
        closestDistance = distance;
        closestEmployee = employee;
        closestIsCorrectOrder = isCorrectOrder;
        closestIsAlternativeSpelling = isAlternativeSpelling;
        closestNameLength = normalizedFirstName.length + normalizedLastName.length;
      }
    });
  });

  if (!closestEmployee) {
    return null;
  }

  const maxLength = Math.max(tokensLength, closestNameLength);

  return {
    employee: closestEmployee,
    distance: closestDistance,
    isCorrectOrder: closestIsCorrectOrder,
    isCloseEnough: closestDistance / maxLength <= MAX_SUGGESTION_DISTANCE_RATIO,
    isAlternativeSpelling: closestIsAlternativeSpelling,
  };
};

/**
 * Checks whether an uploaded file's name follows the "Surname Name" order
 * used by the HRM export (the source of truth), unlike the CV's own
 * self-intro line, which always starts with the first name.
 *
 * Matching is distance-based rather than exact, so a typo in either the
 * surname or the name (or both, e.g. "Mikhevich Nikita" for the real
 * "Mihnevich Nikita") still surfaces the closest real employee instead of
 * silently giving up. A leading "Copy of " is ignored when matching, but the
 * file is still flagged so it gets renamed to plain "Surname Name".
 */
export const getFileNameHrmMatch = (
  fileName: string,
  employeesList: Employee[],
): FileNameHrmMatch | null => {
  const closest = findClosestEmployeeByFileName(fileName, employeesList);

  if (!closest) {
    return null;
  }

  const { employee, distance, isCorrectOrder, isCloseEnough, isAlternativeSpelling } = closest;
  // Always recommend the email spelling, even when the file name matched the
  // HRM-field one or a short form of the first name.
  const recommendedFileName = `${employee.lastName} ${employee.firstName}`;

  const hasCopyPrefix = COPY_PREFIX_REGEX.test(fileName);

  if (distance === 0 && (isAlternativeSpelling || hasCopyPrefix)) {
    return { isMatch: false, recommendedFileName };
  }

  if (distance === 0) {
    return isCorrectOrder ? { isMatch: true } : { isMatch: false, recommendedFileName };
  }

  return {
    isMatch: false,
    recommendedFileName: isCloseEnough ? recommendedFileName : undefined,
  };
};
