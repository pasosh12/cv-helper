import { describe, expect, it } from "vitest";
import { parseReleaseDateCell, parseTechnologiesCsv } from "./parseTechnologiesCsv";

describe("parseReleaseDateCell", () => {
  it.each([
    ["Claude Code (2025-02)", ["Claude Code", "2025-02"]],
    ["Claude Code (2025.2)", ["Claude Code", "2025-02"]],
    ["Claude Code (02.2025)", ["Claude Code", "2025-02"]],
    ["Claude Code (2/2025)", ["Claude Code", "2025-02"]],
    ["Claude Code (2025)", ["Claude Code", "2025-01"]],
    ["  React (2013-05)  ", ["React", "2013-05"]],
    ["Meta Conversions API (CAPI) (2021-10)", ["Meta Conversions API (CAPI)", "2021-10"]],
  ])("%s", (cell, expected) => {
    expect(parseReleaseDateCell(cell)).toEqual(expected);
  });

  it.each(["REST", "AI tools", "Meta Conversions API (CAPI)", "Tool (2025-13)", ""])(
    "skips %j",
    (cell) => {
      expect(parseReleaseDateCell(cell)).toBeUndefined();
    },
  );
});

describe("parseTechnologiesCsv", () => {
  it("reads the columns as sections, with and without release dates", () => {
    const csv =
      'AI tools,Backend\r\nClaude (2023-03),"Express, Node (2010-11)"\nREST,NestJS (2017-05)\n,GraphQL\n';
    expect(parseTechnologiesCsv(csv)).toEqual({
      sections: {
        "AI tools": ["Claude", "REST"],
        Backend: ["Express, Node", "NestJS", "GraphQL"],
      },
      releaseDates: {
        Claude: "2023-03",
        "Express, Node": "2010-11",
        NestJS: "2017-05",
      },
    });
  });
});
