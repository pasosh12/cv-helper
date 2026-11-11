import { Employee } from "@/modules/constants";
import { areFirstNameAliases } from "./firstNameAliases";
import { getEmployeeNameVariants } from "./getEmployeeNameVariants";
import { getNamesakes } from "./getNamesakes";
import { normalizeString } from "./normalizeString";

/**
 * Tries to pin down which specific HRM employee a CV's self-intro name
 * belongs to. A CV name always starts with the first name followed by the
 * last name abbreviated to its first one or two letters, so the first name
 * alone is often ambiguous (several employees can share it) - when it is,
 * the abbreviation (if present) is used to narrow it down to one person.
 * Returns undefined when no employee - or more than one - fits.
 */
export const resolveEmployeeFromCvName = (
  name: string,
  employeesList: Employee[],
): Employee | undefined => {
  const tokens = (name || "").trim().split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    return undefined;
  }

  const [firstToken, secondToken] = tokens;
  const normalizedFirstToken = normalizeString(firstToken);

  // Both the email and the HRM-field spelling count here: this only decides
  // whose data (e.g. age) to use, not what name to recommend.
  // A short form ("Vlad") counts too.
  const isSameFirstName = (firstName: string) =>
    normalizeString(firstName) === normalizedFirstToken ||
    areFirstNameAliases(firstName, normalizedFirstToken);

  const firstNameMatches = employeesList.filter((employee) =>
    getEmployeeNameVariants(employee).some((variant) => isSameFirstName(variant.firstName)),
  );

  if (firstNameMatches.length === 0) {
    return undefined;
  }

  if (firstNameMatches.length === 1) {
    return firstNameMatches[0];
  }

  const normalizedAbbreviation = normalizeString(secondToken || "");

  if (!normalizedAbbreviation) {
    return undefined;
  }

  const narrowedMatches = firstNameMatches.filter((employee) =>
    getEmployeeNameVariants(employee).some(
      (variant) =>
        isSameFirstName(variant.firstName) &&
        normalizeString(variant.lastName).startsWith(normalizedAbbreviation),
    ),
  );

  if (narrowedMatches.length === 1) {
    return narrowedMatches[0];
  }

  // Several matches that are all namesakes (e.g. two "Pavel Mikhailau") are
  // still "the" person as far as the name goes - getNamesakes lists them all.
  const [firstMatch] = narrowedMatches;
  const isAllNamesakes =
    narrowedMatches.length > 1 &&
    getNamesakes(firstMatch, employeesList).length === narrowedMatches.length;

  return isAllNamesakes ? firstMatch : undefined;
};
