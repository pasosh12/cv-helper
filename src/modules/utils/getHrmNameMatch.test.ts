import { describe, expect, it } from "vitest";
import { employees } from "@/modules/constants";
import { getHrmNameMatch } from "./getHrmNameMatch";

describe("getHrmNameMatch", () => {
  it("returns null when there is no name to check yet", () => {
    expect(getHrmNameMatch("", employees)).toBeNull();
  });

  it("matches on the first name alone, even with an abbreviated surname", () => {
    expect(getHrmNameMatch("Uladzislau B.", employees)).toEqual({ isMatch: true });
    expect(getHrmNameMatch("Nikita M.", employees)).toEqual({ isMatch: true });
  });

  it("doesn't care whether the abbreviation after the first name is right", () => {
    // CVs always abbreviate the surname (sometimes to a transliteration like
    // "Х" -> "Kh"), so only the first name is checked.
    expect(getHrmNameMatch("Uladzislau Zz", employees)).toEqual({ isMatch: true });
  });

  it("flags a typo'd first name and recommends the closest real one", () => {
    const result = getHrmNameMatch("Uladzyslau B.", employees);
    expect(result?.isMatch).toBe(false);
    expect(result?.recommendedEmployee?.firstName).toBe("Uladzislau");
  });

  it("flags a reversed 'Surname N.' and recommends the same employee as 'Name S.'", () => {
    const result = getHrmNameMatch("Kibisau U.", employees);
    expect(result?.isMatch).toBe(false);
    expect(result?.recommendedEmployee?.lastName).toBe("Kibisau");
    expect(result?.recommendedEmployee?.firstName).toBe("Uladzislau");

    // Old HRM-field spelling still points to the same person.
    expect(getHrmNameMatch("Kibisov V.", employees)?.recommendedEmployee?.lastName).toBe("Kibisau");
  });

  it("flags a full surname and recommends the abbreviated form", () => {
    [
      "Uladzislau Kibisau.",
      "Uladzislau Kibisau",
      "Uladzislau Kibisov",
      "Uladzislau Kibisay",
    ].forEach((name) => {
      const result = getHrmNameMatch(name, employees);
      expect(result?.isMatch).toBe(false);
      expect(result?.recommendedEmployee?.lastName).toBe("Kibisau");
    });
  });

  it("accepts a one- or two-letter abbreviation", () => {
    expect(getHrmNameMatch("Uladzislau K.", employees)).toEqual({ isMatch: true });
    expect(getHrmNameMatch("Uladzislau Kh.", employees)).toEqual({ isMatch: true });
  });

  it("flags an abbreviation longer than two letters and recommends one letter", () => {
    ["Uladzislau Kib.", "Uladzislau Kibi"].forEach((name) => {
      const result = getHrmNameMatch(name, employees);
      expect(result?.isMatch).toBe(false);
      expect(result?.recommendedEmployee?.lastName).toBe("Kibisau");
    });

    const zuyeu = getHrmNameMatch("Aliaksandr Zuy.", employees);
    expect(zuyeu?.isMatch).toBe(false);
    expect(zuyeu?.recommendedEmployee?.lastName).toBe("Zuyeu");
  });

  it("gives no recommendation for a name with nothing close in the roster", () => {
    expect(getHrmNameMatch("Zzzyxx Qqqrrr", employees)).toEqual({ isMatch: false });
  });

  describe("against every real employee in the roster", () => {
    it("recognizes each employee's own abbreviated CV name as a match", () => {
      employees.forEach((employee) => {
        const abbreviatedCvName = `${employee.firstName} ${employee.lastName[0]}.`;
        expect(getHrmNameMatch(abbreviatedCvName, employees)).toEqual({ isMatch: true });
      });
    });
  });
});
