import { Employee } from "@/modules/constants";
import { areFirstNameAliases } from "./firstNameAliases";
import { getEmployeeNameVariants } from "./getEmployeeNameVariants";
import { levenshteinDistance } from "./levenshteinDistance";
import {
  MAX_SUGGESTION_DISTANCE_RATIO,
  MAX_SURNAME_ABBREVIATION_LENGTH,
} from "./nameMatchingConstants";
import { normalizeString } from "./normalizeString";

export interface HrmNameMatch {
  /** The candidate name matches someone in the HRM export. */
  isMatch: boolean;
  /** Closest HRM name worth suggesting, only set when isMatch is false. */
  recommendedEmployee?: Employee;
}

/**
 * Compares the name parsed from an uploaded CV against the HRM employees
 * roster. A CV name always starts with the first name, followed by the last
 * name abbreviated to one or two letters (e.g. "Х" is transliterated as
 * "Kh") - so the last name can't be checked reliably, only the first name.
 * A reversed "Surname N." or a surname longer than two letters ("Name Sur.",
 * "Name Surname") is flagged and the abbreviated "Name S." recommended.
 */
export const getHrmNameMatch = (name: string, employeesList: Employee[]): HrmNameMatch | null => {
  const normalizedCandidate = normalizeString(name || "");

  if (!normalizedCandidate) {
    return null;
  }

  const [firstNameToken = "", secondToken = ""] = (name || "").trim().split(/\s+/);
  const normalizedFirstName = normalizeString(firstNameToken);

  const firstNameMatches = employeesList.filter(
    (employee) => normalizeString(employee.firstName) === normalizedFirstName,
  );

  if (firstNameMatches.length > 0) {
    const normalizedAbbreviation = normalizeString(secondToken);

    // CVs abbreviate the surname to at most two letters ("Uladzislau K.",
    // "Uladzislau Kh."); whether those letters are right isn't checked.
    if (normalizedAbbreviation.length <= MAX_SURNAME_ABBREVIATION_LENGTH) {
      return { isMatch: true };
    }

    // Anything longer ("Uladzislau Kib.", "Uladzislau Kibisau.") is flagged,
    // and the employee whose surname it's closest to - read as either the
    // full surname or its beginning - is recommended as "Name S.".
    let closestEmployee: Employee | undefined;
    let closestDistance = Infinity;
    let isClosestTied = false;

    firstNameMatches.forEach((employee) => {
      const distance = Math.min(
        ...getEmployeeNameVariants(employee).map((variant) => {
          const normalizedLastName = normalizeString(variant.lastName);
          return Math.min(
            levenshteinDistance(normalizedAbbreviation, normalizedLastName),
            levenshteinDistance(
              normalizedAbbreviation,
              normalizedLastName.slice(0, normalizedAbbreviation.length),
            ),
          );
        }),
      );

      if (distance < closestDistance) {
        closestDistance = distance;
        closestEmployee = employee;
        isClosestTied = false;
      } else if (distance === closestDistance) {
        isClosestTied = true;
      }
    });

    return {
      isMatch: false,
      recommendedEmployee: isClosestTied ? undefined : closestEmployee,
    };
  }

  // Reversed "Surname N." (e.g. "Kibisau U."): the first token is a full
  // surname, so the abbreviation (if any) narrows it to the first name.
  const normalizedAbbreviation = normalizeString(secondToken);
  const reversedMatches = employeesList.filter((employee) =>
    getEmployeeNameVariants(employee).some(
      (variant) =>
        normalizeString(variant.lastName) === normalizedFirstName &&
        normalizeString(variant.firstName).startsWith(normalizedAbbreviation),
    ),
  );

  if (reversedMatches.length > 0) {
    // Several employees fit (e.g. two "Pavel Mikhailau") - don't guess.
    return {
      isMatch: false,
      recommendedEmployee: reversedMatches.length === 1 ? reversedMatches[0] : undefined,
    };
  }

  // A short form or another transliteration of the first name ("Vlad K."
  // for "Uladzislau K.") is flagged, and the full email spelling recommended
  // when the abbreviation narrows it down to one employee.
  const aliasMatches = employeesList.filter(
    (employee) =>
      areFirstNameAliases(normalizedFirstName, employee.firstName) &&
      getEmployeeNameVariants(employee).some((variant) =>
        normalizeString(variant.lastName).startsWith(normalizedAbbreviation),
      ),
  );

  if (aliasMatches.length > 0) {
    return {
      isMatch: false,
      recommendedEmployee: aliasMatches.length === 1 ? aliasMatches[0] : undefined,
    };
  }

  // The HRM-field spelling is matched too, but a name written that way is
  // still flagged, and the recommendation is always the email spelling.
  let closestEmployee: Employee | undefined;
  let closestNameLength = 0;
  let closestDistance = Infinity;

  employeesList.forEach((employee) => {
    getEmployeeNameVariants(employee).forEach((variant) => {
      const direct = normalizeString(`${variant.firstName}${variant.lastName}`);
      const reversed = normalizeString(`${variant.lastName}${variant.firstName}`);
      const distance = Math.min(
        levenshteinDistance(normalizedCandidate, direct),
        levenshteinDistance(normalizedCandidate, reversed),
      );

      if (distance < closestDistance) {
        closestDistance = distance;
        closestEmployee = employee;
        closestNameLength = direct.length;
      }
    });
  });

  if (!closestEmployee) {
    return { isMatch: false };
  }

  const maxLength = Math.max(normalizedCandidate.length, closestNameLength);
  const isCloseEnoughToSuggest = closestDistance / maxLength <= MAX_SUGGESTION_DISTANCE_RATIO;

  return {
    isMatch: false,
    recommendedEmployee: isCloseEnoughToSuggest ? closestEmployee : undefined,
  };
};
