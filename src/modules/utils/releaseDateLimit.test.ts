import { describe, expect, it } from "vitest";
import { exceedsAllowedYears, getAllowedYears } from "./releaseDateLimit";

describe("getAllowedYears", () => {
  it("is the full years between release and last use", () => {
    expect(getAllowedYears("2022-11", "2025-05")).toBe(2); // 30 months
    expect(getAllowedYears("2022-11", "2025-11")).toBe(3);
  });

  it("never goes below 1, even when used before the release", () => {
    expect(getAllowedYears("2025-02", "2025-04")).toBe(1);
    expect(getAllowedYears("2025-02", "2024-01")).toBe(1);
  });
});

describe("exceedsAllowedYears", () => {
  it("flags a range that shows more years than the tool has existed", () => {
    expect(exceedsAllowedYears(36, "2022-11", "2025-05")).toBe(true); // 3 > 2
    expect(exceedsAllowedYears(24, "2022-11", "2025-05")).toBe(false);
  });
});

describe("setReleaseDates", () => {
  it("makes the sheet the only source: removed tools lose their date", async () => {
    const { getReleaseDate, setReleaseDates } = await import("./releaseDateLimit");
    expect(getReleaseDate("React")).toBeUndefined(); // not loaded yet
    setReleaseDates({ React: "2013-05" });
    expect(getReleaseDate("React")).toBe("2013-05");
    setReleaseDates({ C: "2020-01" });
    expect(getReleaseDate("c")).toBe("2020-01");
    expect(getReleaseDate("React")).toBeUndefined();
  });

  it("keeps C, C# and C++ apart", async () => {
    const { getReleaseDate, setReleaseDates } = await import("./releaseDateLimit");
    setReleaseDates({ C: "2020-01", "C#": "2000-07", "C++": "1985-10" });
    expect(getReleaseDate("C")).toBe("2020-01");
    expect(getReleaseDate("c#")).toBe("2000-07");
    expect(getReleaseDate("C++")).toBe("1985-10");
  });
});
