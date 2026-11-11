import { describe, expect, it } from "vitest";
import { employees } from "@/modules/constants";
import { formatAbbreviatedName } from "./formatAbbreviatedName";
import { getHrmNameMatch } from "./getHrmNameMatch";
import { getFileNameHrmMatch } from "./getFileNameHrmMatch";
import { getNamesakes } from "./getNamesakes";
import { resolveEmployeeFromCvName } from "./resolveEmployeeFromCvName";
import { resolveEmployeeFromFileName } from "./resolveEmployeeFromFileName";

// End-to-end scenarios for the CV-name check against the real roster: the
// recommendation shown in the UI is formatAbbreviatedName(recommendedEmployee).
const recommendedCvName = (name: string) => {
  const match = getHrmNameMatch(name, employees);
  return match?.recommendedEmployee ? formatAbbreviatedName(match.recommendedEmployee) : undefined;
};

describe("CV name scenarios", () => {
  describe("same first name and surname initial: the longer spelling picks the person", () => {
    it.each([
      ["Uladzislau Kaz.", 3726, "Uladzislau K."], // Kazadoi, not Karol or Kibisau
      ["Dzmitry Mar.", 4993, "Dzmitry M."], // Markouski
      ["Dzmitry Mit.", 4734, "Dzmitry M."], // Mitsaliuk
      ["Dzmitry Myt.", 3749, "Dzmitry M."], // Mytsko
      ["Yahor Sar.", 3777, "Yahor S."], // Sarokin, not Shynkarevich or Sasnouski
      ["Yahor Sas.", 4942, "Yahor S."], // Sasnouski
    ])("%s -> employee %i, recommended %s", (name, id, recommended) => {
      const match = getHrmNameMatch(name, employees);
      expect(match?.isMatch).toBe(false);
      expect(match?.recommendedEmployee?.id).toBe(id);
      expect(recommendedCvName(name)).toBe(recommended);
    });
  });

  describe("a tie between employees gives no recommendation", () => {
    it.each(["Uladzislau Kxx.", "Pavel Mikhailau"])("%s", (name) => {
      expect(getHrmNameMatch(name, employees)).toEqual({ isMatch: false });
    });
  });

  describe("one- or two-letter abbreviations are accepted", () => {
    it.each(["Andrei Kh.", "Yahor Sh.", "Artem Zh.", "Uladzislau K."])("%s", (name) => {
      expect(getHrmNameMatch(name, employees)).toEqual({ isMatch: true });
    });
  });

  describe("short surnames: the full surname or 3+ letters are flagged", () => {
    it.each([
      ["Basel Issa", "Basel I."],
      ["Dmitry Hai.", "Dmitry H."],
      ["Dmitry Hais", "Dmitry H."],
    ])("%s -> %s", (name, recommended) => {
      expect(getHrmNameMatch(name, employees)?.isMatch).toBe(false);
      expect(recommendedCvName(name)).toBe(recommended);
    });
  });

  describe("reversed 'Surname N.'", () => {
    it("recommends 'Name S.' when it points to one employee", () => {
      expect(getHrmNameMatch("Kazadoi U.", employees)?.isMatch).toBe(false);
      expect(recommendedCvName("Kazadoi U.")).toBe("Uladzislau K.");
    });

    it("gives no recommendation when two employees share that surname and initial", () => {
      // Two different "Pavel Mikhailau" (ids 3746 and 1644).
      expect(getHrmNameMatch("Mikhailau P.", employees)).toEqual({ isMatch: false });
    });
  });

  describe("age comes from the file name first, the CV name second", () => {
    const resolveCandidate = (fileName: string, cvName: string) =>
      resolveEmployeeFromFileName(fileName, employees) ??
      resolveEmployeeFromCvName(cvName, employees);

    it("file name wins over a CV name pointing at someone else", () => {
      expect(resolveCandidate("Kazadoi Uladzislau 7+.docx", "Uladzislau Kib.")?.id).toBe(3726);
      expect(recommendedCvName("Uladzislau Kib.")).toBe("Uladzislau K.");
    });

    it("an old-spelling or 'Copy of' file name still resolves the right person", () => {
      expect(resolveCandidate("Copy of Kibisov Vladislav.docx", "")?.lastName).toBe("Kibisau");
      expect(resolveCandidate("Copy of Uladzislau Kibisau 7+", "")?.lastName).toBe("Kibisau");
    });

    it("falls back to the CV name when the file name has no recognizable name", () => {
      expect(resolveCandidate("resume.docx", "Uladzislau Kaz.")?.id).toBe(3726);
    });
  });

  describe("namesakes: two different 'Pavel Mikhailau'", () => {
    const namesakeIds = (fileName: string, cvName: string) => {
      const candidate =
        resolveEmployeeFromFileName(fileName, employees) ??
        resolveEmployeeFromCvName(cvName, employees);
      return candidate
        ? getNamesakes(candidate, employees)
            .map((employee) => employee.id)
            .sort()
        : [];
    };

    it("lists both from the file name, in either order", () => {
      expect(namesakeIds("Mikhailau Pavel 5+.docx", "")).toEqual([1644, 3746]);
      expect(namesakeIds("Pavel Mikhailau.docx", "")).toEqual([1644, 3746]);
      expect(namesakeIds("Copy of Mikhailov Pavel.docx", "")).toEqual([1644, 3746]);
    });

    it("lists both from the CV name when the file name has none", () => {
      expect(namesakeIds("resume.docx", "Pavel Mi.")).toEqual([1644, 3746]);
    });

    it("lists only the person themself when there are no namesakes", () => {
      expect(namesakeIds("Kibisau Uladzislau.docx", "")).toEqual([
        employees.find((employee) => employee.lastName === "Kibisau")!.id,
      ]);
    });
  });

  describe("short forms of the first name ('Vlad' for 'Uladzislau')", () => {
    it("finds the employee from a file name with a short form and a surname typo", () => {
      expect(getFileNameHrmMatch("Vlad Kozodoi 7+ (template)", employees)).toEqual({
        isMatch: false,
        recommendedFileName: "Kazadoi Uladzislau",
      });
      expect(resolveEmployeeFromFileName("Vlad Kozodoi 7+ (template)", employees)?.id).toBe(3726);
    });

    it("flags an exact short-form file name and recommends the full name", () => {
      expect(getFileNameHrmMatch("Kazadoi Vlad.docx", employees)).toEqual({
        isMatch: false,
        recommendedFileName: "Kazadoi Uladzislau",
      });
      expect(getFileNameHrmMatch("Dima Zhytnikau.docx", employees)).toEqual({
        isMatch: false,
        recommendedFileName: "Zhytnikau Dzmitry",
      });
    });

    it("flags a short form in the CV name", () => {
      // Three Uladzislau K. - the CV name alone can't pick one.
      expect(getHrmNameMatch("Vlad K.", employees)).toEqual({ isMatch: false });
      // "Kaz" narrows it to Kazadoi.
      expect(recommendedCvName("Vlad Kaz.")).toBe("Uladzislau K.");
      // Two Zhenya Kr. (Krahel, Krauchanka) - no guess; "Krau" picks one.
      expect(getHrmNameMatch("Zhenya Kr.", employees)).toEqual({ isMatch: false });
      expect(recommendedCvName("Zhenya Krau.")).toBe("Yauhen K.");
    });

    it("resolves the person from a short-form CV name when it's unambiguous", () => {
      expect(resolveEmployeeFromCvName("Vlad Kaz.", employees)?.id).toBe(3726);
    });

    it("keeps the exact full name a match", () => {
      expect(getHrmNameMatch("Uladzislau K.", employees)).toEqual({ isMatch: true });
      expect(getFileNameHrmMatch("Kazadoi Uladzislau.docx", employees)).toEqual({ isMatch: true });
    });
  });
});
