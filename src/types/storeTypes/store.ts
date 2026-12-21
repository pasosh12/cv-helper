export interface IProject {
  id: number;
  firstDate: string;
  lastDate: string;
  technologies: string[] | null;
  responsibilities: string[];
  dateRange: number;
  name: string;
  description: string;
}

export interface IProjectData {
  dates: string[];
  technologies: string[];
  name: string;
  description: string;
  responsibilities: string[];
}

export interface ITechnologiesMap {
  [index: string]: { name: string; orderWeight: number };
}

export interface ITechnology {
  name: string;
  range: number;
  lastUsed: string;
  /** Full "YYYY-MM" of the newest project that used it (lastUsed is just the year). */
  lastUsedDate?: string;
  /** First public release, "YYYY-MM", when known. */
  releaseDate?: string;
  /** Months of the projects using it that fall on or after its release. */
  monthsAfterRelease?: number;
  /** Projects that ended before the tool was even released, e.g. "Foo (2018-01 - 2019-03)". */
  projectsBeforeRelease?: string[];
  /** AI tool whose range was cut down to the time since its release. */
  cappedByRelease?: boolean;
  /** Used before its release, or (non-AI) more years than it has existed - highlighted in the app only. */
  exceedsRelease?: boolean;
}

export interface ITechnologiesTableData {
  [index: string]: ITechnology[];
}

export interface ISummaryField {
  [index: string]: string[];
}

export interface SelfInfo {
  name: string;
  roles: string;
  education: string;
  selfIntro: string;
}

export interface IProjectsStore {
  nextId: number;
  importResetSignal: number;
  technologiesMap: ITechnologiesMap;
  table: ITechnologiesTableData;
  name: string;
  roles: string;
  education: string;
  selfIntro: string;
  fileName: string;
  /** Google Drive file id the current CV was imported from, or null for a local upload. */
  sourceDocId: string | null;
  /** True when sourceDocId points to a native Google Doc (editable via the Docs API). */
  isNativeGoogleDoc: boolean;
  projects: IProject[];
  summary: ISummaryField;
  hasCollisions: boolean;
  duplicatedValues: string[];
  notFoundTechnologies: string[];
  addSelfInfo: (selfInfo: SelfInfo) => void;
  clearStore: () => void;
  clearAll: () => void;
  addEmptyProject: () => void;
  addProject: (project: IProject) => void;
  setFileName: (name: string) => void;
  setName: (name: string) => void;
  setSourceDoc: (docId: string | null, isNativeGoogleDoc: boolean) => void;
  setDate: (id: number, dates: string, range: number) => void;
  setTechnologies: (id: number, technologies: string) => void;
}
