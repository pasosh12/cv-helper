import { normalizeString } from "@/modules/utils/normalizeString";
import { calculateDateRange } from "@/modules/utils/calculateDateRange";
import {
  IProject,
  ITechnologiesMap,
  ITechnologiesTableData,
  ISectionsSortingWeights,
  ITechnology,
} from "@/types/storeTypes";
import { sectionsOrder } from "../constants/sectionsOrder";
import { SectionsNames } from "@/enums/sectionsNames";
import {
  exceedsAllowedYears,
  getAllowedYears,
  getReleaseDate,
} from "@/modules/utils/releaseDateLimit";

/**
 * Months of a project that fall on or after a tool's release - the only part
 * of the project the tool could have been used in. 0 when the whole project
 * ended before the release (e.g. Claude, released 2023-03, on a 2018 project).
 */
const getMonthsAfterRelease = (project: IProject, releaseDate: string): number => {
  if (project.lastDate.slice(0, 7) < releaseDate) return 0;
  const start = project.firstDate.slice(0, 7) > releaseDate ? project.firstDate : releaseDate;
  return Math.max(0, calculateDateRange(start, project.lastDate));
};

/**
 * Checks every technology against its release date, per project:
 * - a project that ended before the release can't have used the tool, so
 *   the tool is highlighted (any section, AI tools included); a project
 *   running across the release is fine - only its months after it count;
 * - AI tools only count the months after their release, and never more than
 *   the allowedYears formula gives - this capped value is what the table
 *   (and the CV it updates) shows;
 * - other tools keep their range but are highlighted when it shows more
 *   years than the formula allows.
 */
const applyReleaseDateLimits = (table: ITechnologiesTableData) => {
  Object.entries(table).forEach(([section, technologies]) => {
    const isAiTools = normalizeString(section) === normalizeString(SectionsNames.AITools);

    technologies.forEach((technology) => {
      const { releaseDate, lastUsedDate } = technology;
      if (!releaseDate || !lastUsedDate) return;

      const usedBeforeRelease = (technology.projectsBeforeRelease?.length ?? 0) > 0;

      if (isAiTools) {
        const allowedMonths = Math.min(
          technology.monthsAfterRelease ?? technology.range,
          getAllowedYears(releaseDate, lastUsedDate) * 12,
        );
        if (technology.range > allowedMonths) {
          technology.range = allowedMonths;
          technology.cappedByRelease = true;
        }
        technology.exceedsRelease = usedBeforeRelease;
        return;
      }

      technology.exceedsRelease =
        usedBeforeRelease || exceedsAllowedYears(technology.range, releaseDate, lastUsedDate);
    });
  });
};

// Here calculate the weights of the technology objects, where weight is the index of the key array
const getTechnologiesWeightsMap = (orderArr: string[]) =>
  orderArr.reduce((acc: ISectionsSortingWeights, item, index) => {
    const normalizedKey = normalizeString(item);
    acc[normalizedKey] = index;
    return acc;
  }, {});

// Here we are sorting the tableOfTechnologies by weights of technologies
const sortTableOfTechnologies = (obj: ITechnologiesTableData): ITechnologiesTableData => {
  const resultObjectArray = Object.entries(obj);
  const wightsMap = getTechnologiesWeightsMap(sectionsOrder);

  const sortedResultObjectArray = resultObjectArray.sort((a, b) => {
    const normalizedKeyA = normalizeString(a[0]);
    const normalizedKeyB = normalizeString(b[0]);
    return wightsMap[normalizedKeyA] - wightsMap[normalizedKeyB];
  });
  const sortedResultObject = Object.fromEntries(sortedResultObjectArray);

  return sortedResultObject;
};

/**
 * Function for calculation TableOfTechnologies where key is a technology name and value is a section name
 * @param {Projects} projects
 * @param {TechnologiesMap} map
 * @returns {TechnologiesTableData}
 */
export const getTableOfTechnologies = (
  projects: IProject[],
  map: ITechnologiesMap,
): {
  table: ITechnologiesTableData;
  notFoundTechnologies: string[];
  notFoundReleaseMismatches: ITechnology[];
} => {
  const resultObj: ITechnologiesTableData = {};
  const notFoundTechnologiesSet = new Set<string>();
  // The release-date check doesn't depend on the knowledge table: a tool
  // missing from it is still checked against the release dates sheet.
  const notFoundReleaseMismatches = new Map<string, ITechnology>();

  projects.forEach((project) => {
    project.technologies?.forEach((techName) => {
      const techNameWithoutBraces = techName.replace(/\([^()]*\)/g, "");
      const normalizedTechName = normalizeString(techNameWithoutBraces);
      const section = map[normalizedTechName];

      if (!section) {
        notFoundTechnologiesSet.add(techName);
        const releaseDate = getReleaseDate(techNameWithoutBraces);
        if (releaseDate && project.lastDate.slice(0, 7) < releaseDate) {
          const mismatch = notFoundReleaseMismatches.get(normalizedTechName) ?? {
            name: techNameWithoutBraces.trim(),
            range: 0,
            lastUsed: project.lastDate.slice(0, 4),
            releaseDate,
            exceedsRelease: true,
            projectsBeforeRelease: [],
          };
          mismatch.projectsBeforeRelease!.push(
            `${project.name || "Project"} (${project.firstDate} - ${project.lastDate})`,
          );
          notFoundReleaseMismatches.set(normalizedTechName, mismatch);
        }
        return;
      }

      const sectionInResult = resultObj[section.name] ?? [];

      const technologyInSection = sectionInResult.find(
        (item) => normalizeString(item.name) === normalizedTechName,
      );
      const releaseDate = getReleaseDate(techNameWithoutBraces);
      const monthsAfterRelease = releaseDate
        ? getMonthsAfterRelease(project, releaseDate)
        : project.dateRange;
      // Only a project that ended before the release can't have used the
      // tool - one running across the release could have adopted it later.
      const beforeRelease =
        releaseDate && project.lastDate.slice(0, 7) < releaseDate
          ? [`${project.name || "Project"} (${project.firstDate} - ${project.lastDate})`]
          : [];

      if (technologyInSection) {
        technologyInSection.range += project.dateRange;
        technologyInSection.monthsAfterRelease =
          (technologyInSection.monthsAfterRelease ?? 0) + monthsAfterRelease;
        technologyInSection.projectsBeforeRelease = [
          ...(technologyInSection.projectsBeforeRelease ?? []),
          ...beforeRelease,
        ];
        if (project.lastDate > (technologyInSection.lastUsedDate ?? "")) {
          technologyInSection.lastUsedDate = project.lastDate.slice(0, 7);
          technologyInSection.lastUsed = project.lastDate.slice(0, 4);
        }
        return;
      }

      resultObj[section.name] = [
        ...sectionInResult,
        {
          name: techNameWithoutBraces.trim(),
          range: project.dateRange,
          lastUsed: project.lastDate.slice(0, 4),
          lastUsedDate: project.lastDate.slice(0, 7),
          releaseDate,
          monthsAfterRelease,
          projectsBeforeRelease: beforeRelease,
        },
      ];
    });
  });

  const notFoundTechnologies = Array.from(notFoundTechnologiesSet);
  applyReleaseDateLimits(resultObj);

  return {
    table: sortTableOfTechnologies(resultObj),
    notFoundTechnologies,
    notFoundReleaseMismatches: Array.from(notFoundReleaseMismatches.values()),
  };
};
