/** Splits CSV text into rows of cells, honouring quoted cells ("a, b" and "" escapes). */
const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  rows.push(row);
  return rows;
};

// "Tool (2025-02)", "Tool (2025.02)", "Tool (02.2025)", "Tool (02/2025)", "Tool (2025)"
const CELL_PATTERN =
  /^(.+?)\s*\(\s*(?:(\d{4})(?:\s*[-./]\s*(\d{1,2}))?|(\d{1,2})\s*[-./]\s*(\d{4}))\s*\)\s*$/;

/** Reads one sheet cell as [tool, "YYYY-MM"], or undefined when it has no (valid) date. */
export const parseReleaseDateCell = (cell: string): [string, string] | undefined => {
  const match = cell.trim().match(CELL_PATTERN);
  if (!match) return undefined;

  const [, name, yearFirst, monthAfter, monthFirst, yearAfter] = match;
  const year = yearFirst ?? yearAfter;
  const month = Number(monthAfter ?? monthFirst ?? 1);
  if (month < 1 || month > 12) return undefined;

  return [name.trim(), `${year}-${String(month).padStart(2, "0")}`];
};

/**
 * Parses the published "Release dates" sheet (CSV): every cell in the form
 * "Tool (YYYY-MM)" becomes an entry; headers and tools without a date are skipped.
 */
export const parseReleaseDatesCsv = (csv: string): Record<string, string> => {
  const result: Record<string, string> = {};
  parseCsv(csv).forEach((row) =>
    row.forEach((cell) => {
      const entry = parseReleaseDateCell(cell);
      if (entry) result[entry[0]] = entry[1];
    }),
  );
  return result;
};
