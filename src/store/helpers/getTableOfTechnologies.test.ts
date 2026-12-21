import { describe, expect, it } from "vitest";
import { IProject, ITechnologiesMap } from "@/types/storeTypes";
import { SectionsNames } from "@/enums/sectionsNames";
import { getTableOfTechnologies } from "./getTableOfTechnologies";

const project = (name: string, firstDate: string, lastDate: string, technologies: string[]) =>
  ({
    id: 0,
    name,
    firstDate,
    lastDate,
    technologies,
    dateRange: 0,
    responsibilities: [],
    description: "",
  }) as IProject;

const withRanges = (projects: IProject[]) =>
  projects.map((p) => {
    const [fy, fm] = p.firstDate.split("-").map(Number);
    const [ly, lm] = p.lastDate.split("-").map(Number);
    return { ...p, dateRange: (ly - fy) * 12 + (lm - fm) };
  });

const map: ITechnologiesMap = {
  claude: { name: SectionsNames.AITools, orderWeight: 0 },
  react: { name: SectionsNames.JavascriptLibraries, orderWeight: 0 },
};

describe("getTableOfTechnologies release-date limits", () => {
  it("highlights Claude used on a 2018 project, even when a recent project also uses it", () => {
    const { table } = getTableOfTechnologies(
      withRanges([
        project("New", "2024-01", "2025-01", ["Claude"]),
        project("Old", "2018-01", "2019-01", ["Claude"]),
      ]),
      map,
    );
    const claude = table[SectionsNames.AITools][0];

    expect(claude.exceedsRelease).toBe(true);
    expect(claude.projectsBeforeRelease).toEqual(["Old (2018-01 - 2019-01)"]);
    expect(claude.range).toBe(12); // the 2018 year doesn't count
    expect(claude.cappedByRelease).toBe(true);
  });

  it("highlights Claude when its only project is from 2018", () => {
    const { table } = getTableOfTechnologies(
      withRanges([project("Old", "2018-01", "2019-01", ["Claude"])]),
      map,
    );
    expect(table[SectionsNames.AITools][0].exceedsRelease).toBe(true);
  });

  it("counts only the months after release on a project that started before it", () => {
    const { table } = getTableOfTechnologies(
      withRanges([project("Long", "2020-01", "2025-03", ["Claude"])]),
      map,
    );
    const claude = table[SectionsNames.AITools][0];
    expect(claude.range).toBe(24); // 2023-03 .. 2025-03
    expect(claude.exceedsRelease).toBe(false); // could have been adopted mid-project
  });

  it("highlights a non-AI tool used before its release without changing its years", () => {
    const { table } = getTableOfTechnologies(
      withRanges([project("Old", "2010-01", "2012-01", ["React"])]),
      map,
    );
    const react = table[SectionsNames.JavascriptLibraries][0];
    expect(react.exceedsRelease).toBe(true);
    expect(react.range).toBe(24);
  });
});

describe("Claude Code (2025-02) on a 2024-01 - 2026-01 project", () => {
  it("is not highlighted and counts only the months after release", () => {
    const { table } = getTableOfTechnologies(
      withRanges([project("P", "2024-01", "2026-01", ["Claude Code"])]),
      { claudecode: { name: SectionsNames.AITools, orderWeight: 0 } },
    );
    const claudeCode = Object.values(table).flat()[0];
    expect(claudeCode.exceedsRelease).toBe(false);
    expect(claudeCode.range).toBe(11); // 2025-02 .. 2026-01
  });
});

describe("tools missing from the knowledge table", () => {
  it("are still checked against their release date", () => {
    const { table, notFoundTechnologies, notFoundReleaseMismatches } = getTableOfTechnologies(
      withRanges([project("Old", "2018-01", "2019-01", ["Claude Code"])]),
      {},
    );
    expect(table).toEqual({});
    expect(notFoundTechnologies).toEqual(["Claude Code"]);
    expect(notFoundReleaseMismatches).toMatchObject([
      {
        name: "Claude Code",
        releaseDate: "2025-02",
        projectsBeforeRelease: ["Old (2018-01 - 2019-01)"],
      },
    ]);
  });
});

describe("Redux Toolkit on 09.2017 - 05.2018", () => {
  it("is highlighted: released 2019-10", () => {
    const { table } = getTableOfTechnologies(
      withRanges([project("P", "2017-09", "2018-05", ["Redux Toolkit"])]),
      { reduxtoolkit: { name: SectionsNames.StateManagementLibraries, orderWeight: 0 } },
    );
    expect(Object.values(table).flat()[0].exceedsRelease).toBe(true);
  });

  it("is not highlighted on a project after the release", () => {
    const { table } = getTableOfTechnologies(
      withRanges([project("P", "2020-01", "2021-01", ["Redux Toolkit"])]),
      { reduxtoolkit: { name: SectionsNames.StateManagementLibraries, orderWeight: 0 } },
    );
    expect(Object.values(table).flat()[0].exceedsRelease).toBe(false);
  });
});

describe("every tool in releaseDates.json", () => {
  it("is highlighted when its only project ended before its release", async () => {
    const { default: releaseDates } = await import(
      "@/modules/constants/releaseDates/releaseDates.json"
    );
    const notHighlighted: string[] = [];

    Object.entries(releaseDates as Record<string, string | null>).forEach(([name, release]) => {
      if (!release) return;
      const [y, m] = release.split("-").map(Number);
      const before = (months: number) => {
        const d = new Date(y, m - 1 - months, 1);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      };
      const key = name
        .replace(/\([^()]*\)/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      const { table } = getTableOfTechnologies(
        withRanges([project("Old", before(13), before(1), [name])]),
        { [key]: { name: SectionsNames.JavascriptLibraries, orderWeight: 0 } },
      );
      const technology = Object.values(table).flat()[0];
      if (!technology?.exceedsRelease) notHighlighted.push(name);
    });

    expect(notHighlighted).toEqual([]);
  });
});
