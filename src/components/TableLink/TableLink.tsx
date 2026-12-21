// The public "Release dates" sheet - anyone can add a tool and its release date.
const RELEASE_DATES_SHEET_LINK =
  "https://docs.google.com/spreadsheets/d/1_I3kSTMS7oSU60og5B95Ijz0NugyLnWg/edit?usp=sharing";

export const TableLink = () => (
  <a href={RELEASE_DATES_SHEET_LINK} target="_blank" rel="noreferrer">
    Table
  </a>
);
