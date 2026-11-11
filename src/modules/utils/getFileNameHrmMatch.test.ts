import { describe, expect, it } from "vitest";
import { employees } from "@/modules/constants";
import { getFileNameHrmMatch } from "./getFileNameHrmMatch";

describe("getFileNameHrmMatch", () => {
  it("returns null when the file name doesn't have two name-like tokens", () => {
    expect(getFileNameHrmMatch("resume.docx", employees)).toBeNull();
  });

  it("matches a file name already in 'Surname Name' order", () => {
    expect(getFileNameHrmMatch("Bulynka_Uladzislau.docx", employees)).toEqual({ isMatch: true });
    expect(getFileNameHrmMatch("Bulynka Uladzislau CV.docx", employees)).toEqual({
      isMatch: true,
    });
  });

  it("uses the name spelling from the work email, not the HRM name fields", () => {
    // HRM name fields say "Vladislav Kibisov", the email is uladzislau.kibisau@.
    expect(getFileNameHrmMatch("Kibisau Uladzislau.docx", employees)).toEqual({ isMatch: true });
    expect(getFileNameHrmMatch("Kibisov Vladislav.docx", employees)).toEqual({
      isMatch: false,
      recommendedFileName: "Kibisau Uladzislau",
    });
  });

  it("ignores a 'Copy of' prefix but still recommends plain 'Surname Name'", () => {
    const expected = { isMatch: false, recommendedFileName: "Bulynka Uladzislau" };
    expect(getFileNameHrmMatch("Copy of Bulynka Uladzislau.docx", employees)).toEqual(expected);
    expect(getFileNameHrmMatch("Copy of Copy of Bulynka Uladzislau", employees)).toEqual(expected);
    expect(getFileNameHrmMatch("copy of Uladzislau_Bulynka.docx", employees)).toEqual(expected);
    expect(getFileNameHrmMatch("Копия Bulynka Uladzislau.docx", employees)).toEqual(expected);
    expect(getFileNameHrmMatch("Copy of Kibisov Vladislav.docx", employees)).toEqual({
      isMatch: false,
      recommendedFileName: "Kibisau Uladzislau",
    });
  });

  it("flags the reversed 'Name Surname' order and recommends 'Surname Name'", () => {
    expect(getFileNameHrmMatch("Uladzislau_Bulynka.docx", employees)).toEqual({
      isMatch: false,
      recommendedFileName: "Bulynka Uladzislau",
    });
  });

  it("still finds the right employee with a typo in the surname", () => {
    // Real employee is "Nikita Mihnevich".
    expect(getFileNameHrmMatch("Mikhevich Nikita.docx", employees)).toEqual({
      isMatch: false,
      recommendedFileName: "Mihnevich Nikita",
    });
  });

  it("still finds the right employee with a typo in both the surname and the name", () => {
    expect(getFileNameHrmMatch("Mikhevich_Nikitaa.docx", employees)).toEqual({
      isMatch: false,
      recommendedFileName: "Mihnevich Nikita",
    });
  });

  it("gives no recommendation for a completely unrelated file name", () => {
    expect(getFileNameHrmMatch("random_unrelated_name.docx", employees)).toEqual({
      isMatch: false,
    });
  });

  describe("against every real employee in the roster", () => {
    it("recognizes each employee's own 'Surname_Name' file name", () => {
      employees.forEach((employee) => {
        const fileName = `${employee.lastName}_${employee.firstName}.docx`;
        expect(getFileNameHrmMatch(fileName, employees)).toEqual({ isMatch: true });
      });
    });

    it("points each HRM-field spelling at the same employee's email spelling", () => {
      employees
        // "Ko'yliyev" is the one HRM surname with a non-letter character; the
        // simple tokenizer splits on it, which is a known limitation unrelated
        // to this check (the email spelling "Koyliyev" doesn't have it).
        .filter((employee) => employee.hrmName && !employee.hrmName.lastName.includes("'"))
        // An old HRM record left behind after a surname change carries the
        // spelling that is now another record's email one (Dziyana Sialiuk ->
        // Aseryna); that one rightly counts as a match for the current record.
        .filter(
          (employee) =>
            !employees.some(
              (other) =>
                other.firstName === employee.hrmName!.firstName &&
                other.lastName === employee.hrmName!.lastName,
            ),
        )
        .forEach((employee) => {
          const { firstName, lastName } = employee.hrmName!;
          const expected = {
            isMatch: false,
            recommendedFileName: `${employee.lastName} ${employee.firstName}`,
          };
          expect(getFileNameHrmMatch(`${lastName}_${firstName}.docx`, employees)).toEqual(expected);
          expect(getFileNameHrmMatch(`${firstName}_${lastName}.docx`, employees)).toEqual(expected);
        });
    });

    it("recommends the correct order for each employee's reversed file name", () => {
      employees.forEach((employee) => {
        const fileName = `${employee.firstName}_${employee.lastName}.docx`;
        expect(getFileNameHrmMatch(fileName, employees)).toEqual({
          isMatch: false,
          recommendedFileName: `${employee.lastName} ${employee.firstName}`,
        });
      });
    });
  });
});
