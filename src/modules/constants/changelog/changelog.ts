export type ChangelogEntry = {
  date: string;
  items: string[];
};

// Newest entry first. Bump CHANGELOG_VERSION whenever a new entry is added
// so the "What's new" modal shows again for everyone.
export const CHANGELOG_VERSION = "2026-11-11";

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-11-11",
    items: [
      "Names are now checked against the spelling in each employee's work email (e.g. Uladzislau Kibisau) instead of the HRM name fields (Vladislav Kibisov). The old HRM spelling still finds the right person, but is flagged with the email spelling recommended.",
      'A "Copy of" prefix in the file name is ignored when looking up the person, and the file is still recommended to be renamed to plain "Surname Name".',
      'Short forms and other spellings of first names are recognized - e.g. "Vlad Kozodoi" is recognized as Kazadoi Uladzislau, and "Vlad K." in the CV is recommended as "Uladzislau K.".',
      'The name in the CV is now flagged when the surname is reversed ("Kibisau U.") or abbreviated to more than two letters ("Uladzislau Kib.", "Uladzislau Kibisau") - the recommendation is first name + one letter.',
      "When the file name already identifies the person, the CV name recommendation uses that person.",
      'Namesakes (same first and last name, different people) show every possible age, e.g. "34 or 25 y.o.".',
    ],
  },
  {
    date: "2026-10-30",
    items: [
      "The summary and the Hays view now sort technologies by what they are instead of putting everything that doesn't fit a category into Frontend - e.g. Keycloak, Auth0, xUnit, .NET libraries, payment and integration tools now go to Backend.",
      "Java, PHP, Python and .NET frameworks are now listed under Backend instead of a separate Java frameworks section.",
      "New summary sections: Message Brokers (Kafka, RabbitMQ, SQS...), Clouds and DevOps (Docker, Kubernetes, CI/CD, Terraform, monitoring). Containerization and CI/CD are merged into DevOps.",
      "IDEs, collaboration tools (Jira, Slack...) and low-code platforms are no longer added to the summary.",
    ],
  },
  {
    date: "2026-10-08",
    items: [
      'Added an "Update Summary" button - rewrites the summary in the imported Google Doc to match the one shown in the app: outdated categories are removed, and headings and lists are formatted consistently and aligned with the candidate description. A popup lists which sections were updated, added or removed.',
      'Added an "Update table" button next to "Copy table" - pushes the professional skills table (Default or Hays view) into the imported Google Doc, keeping the document\'s own table styling.',
      "The CV's name and the file name are now checked against the HRM employee list - shown in green when they match, in red with a recommended spelling when they don't.",
      'Added an "Apply recommended" button - renames the Google Drive file and fixes the name inside the Google Doc in one click.',
      'The candidate\'s age is now shown next to "Source:", along with the recommended maximum years of experience.',
      'Added a "Birthdays" button - a searchable list of everyone\'s date of birth and age.',
      "Google sign-in now also asks for permission to edit your Drive files and Docs, which the new buttons need. If one of them reports a missing permission, sign out and sign back in.",
    ],
  },
  {
    date: "2026-08-22",
    items: [
      'Added a "Hays" view for the professional skills table - group technologies into broad categories (Frontend, Backend, AI tools, etc.) with one click next to "Copy table".',
      "Fixed an issue that could cause Google sign-in to fail with a server error.",
      "Fixed text and section layout so headings and columns resize smoothly instead of overlapping when the window is narrower or the page is zoomed.",
    ],
  },
  {
    date: "2026-04-12",
    items: [
      "Fixed session-expiration errors that could interrupt file export and download after being signed in for a while.",
      "Various UI fixes and polish.",
      "Updated the app icon.",
    ],
  },
];
