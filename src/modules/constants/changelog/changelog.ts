export type ChangelogEntry = {
  date: string;
  items: string[];
};

// Newest entry first. Bump CHANGELOG_VERSION whenever a new entry is added
// so the "What's new" modal shows again for everyone. URLs in items are
// rendered as links.
export const CHANGELOG_VERSION = "2026-12-21";

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-12-21",
    items: [
      "Technologies are now checked against their release date. A tool listed in a project that ended before the tool was released (e.g. Claude in 2018, Redux Toolkit in 2017) is highlighted in red in the professional skills table - hover it to see which projects. A project that runs across the release date is fine.",
      "A red banner above the table shows how many release-date mismatches there are and lists them, so you don't have to scroll through the whole table. Tools missing from the technologies sheet are checked too.",
      'AI tools never get more years than have passed since their release: only the months after the release count, and "Update table" writes the corrected years into the CV.',
      'Release dates come from a public Google Sheet in the form "Tool (YYYY-MM)" - anyone can add a new tool or fix a date there. The "Table" link at the top now opens it: https://docs.google.com/spreadsheets/d/1_I3kSTMS7oSU60og5B95Ijz0NugyLnWg/edit?usp=sharing - the app picks changes up on reload, on "Refetch Database", or every minute while auto-sync is on (Google may take up to 5 minutes to publish an edit).',
      'With auto-sync ("Auto") on, a brown-grey dot appears next to "Update table" and "Update Summary" whenever the CV has changed and that button would update it.',
      "The usual cv-helper keeps working in production: https://cv-helper-new.netlify.app/app",
      "Noticed a bug? Message Daniil Shyshayeu in Google Chat so it can be fixed.",
    ],
  },
];
