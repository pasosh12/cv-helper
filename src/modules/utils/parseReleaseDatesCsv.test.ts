import { describe, expect, it } from "vitest";
import { parseReleaseDateCell, parseReleaseDatesCsv } from "./parseReleaseDatesCsv";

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

describe("parseReleaseDatesCsv", () => {
  it("reads every dated cell, including quoted ones", () => {
    const csv =
      'AI tools,Backend\r\nClaude (2023-03),"Express, Node (2010-11)"\nREST,NestJS (2017-05)\n';
    expect(parseReleaseDatesCsv(csv)).toEqual({
      Claude: "2023-03",
      "Express, Node": "2010-11",
      NestJS: "2017-05",
    });
  });
});
