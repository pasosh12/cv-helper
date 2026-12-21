import { makeAutoObservable, runInAction } from "mobx";
import {
  IProjectsStore,
  ITechnologiesTableData,
  ITechnology,
  IProject,
  ITechnologiesMap,
  ISummaryField,
  SelfInfo,
} from "@/types/storeTypes/store";
import { getCurrentMonth } from "@/modules/utils/getCurrentMonth";
import { normalizeDates } from "@/modules/utils/normalizeDates";
import { getSummary, getTableOfTechnologies, getTechnologiesMap } from "./helpers";
import { CvSyncStatus } from "@/services/google-docs";
import { parseReleaseDatesCsv } from "@/modules/utils/parseReleaseDatesCsv";
import { setReleaseDates } from "@/modules/utils/releaseDateLimit";
import { splitStringByCommaWithoutCommasInBraces } from "@/modules/components/DocumentInput/utils/helpers/splitStringByCommaWithoutCommasInBraces";

const currentMonth = getCurrentMonth();

// Public "Release dates" sheet (Publish to web > CSV) - anyone can add a tool
// and its date there. VITE_RELEASE_DATES_SHEET_CSV can point elsewhere.
const RELEASE_DATES_SHEET_CSV =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSyOiFuluny48wsrkkUSyYhEDpAoP_Jm9Zwj-VbA1lU19J1dGlwbbiP-t_s9XJGeQ/pub?gid=1024724385&single=true&output=csv";

export class ProjectsStore implements IProjectsStore {
  nextId: number = 1;
  importResetSignal: number = 0;
  technologiesMap: ITechnologiesMap = {};
  projects: IProject[] = [
    {
      id: 0,
      firstDate: currentMonth,
      lastDate: currentMonth,
      dateRange: 0,
      technologies: [],
      responsibilities: [],
      name: "",
      description: "",
    },
  ];
  table: ITechnologiesTableData = {};
  summary: ISummaryField = {};
  hasCollisions: boolean = false;
  duplicatedValues: string[] = [];
  notFoundTechnologies: string[] = [];
  /** Tools missing from the knowledge table but listed in projects that ended before their release. */
  notFoundReleaseMismatches: ITechnology[] = [];
  tableLink: string = "";
  fileName: string = "";
  sourceDocId: string | null = null;
  isNativeGoogleDoc: boolean = false;
  /** Whether the linked doc's table/summary lag behind the app - only checked while auto-sync is on. */
  cvSyncStatus: CvSyncStatus | null = null;
  name = "";
  roles = "";
  education: string = "";
  selfIntro: string = "";

  constructor() {
    makeAutoObservable(this);
    this.fetchTableData();
  }

  /**
   * Loads the public "Release dates" sheet (published as CSV) and recomputes
   * the table with it - the sheet fully replaces the bundled dates. If it
   * fails, the dates in use stay as they are.
   */
  fetchReleaseDates = async () => {
    const url = import.meta.env.VITE_RELEASE_DATES_SHEET_CSV || RELEASE_DATES_SHEET_CSV;

    try {
      // Cache-buster, so a just-edited sheet isn't served from the browser cache.
      const separator = url.includes("?") ? "&" : "?";
      const response = await fetch(`${url}${separator}_=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const dates = parseReleaseDatesCsv(await response.text());
      // An empty result means the sheet came back broken, not that it's empty.
      if (Object.keys(dates).length === 0) throw new Error("No dated tools in the sheet");

      runInAction(() => {
        setReleaseDates(dates);
        this.updateTable();
      });
    } catch (error) {
      console.error("Failed to fetch release dates, using the bundled ones:", error);
    }
  };

  private updateProjects = () => {
    this.projects = normalizeDates(this.projects);
  };

  private updateSummary = () => {
    const { summary, hasCollisions, duplicatedValues } = getSummary(
      this.projects,
      this.technologiesMap,
    );
    this.summary = summary;
    this.hasCollisions = hasCollisions;
    this.duplicatedValues = duplicatedValues;
  };

  private updateTable = () => {
    const { table, notFoundTechnologies, notFoundReleaseMismatches } = getTableOfTechnologies(
      this.projects,
      this.technologiesMap,
    );
    this.table = table;
    this.notFoundTechnologies = notFoundTechnologies;
    this.notFoundReleaseMismatches = notFoundReleaseMismatches;
  };

  private updateProjectsSummaryAndTable = () => {
    this.updateProjects();
    this.updateTable();
    this.updateSummary();
  };

  addSelfInfo = (selfInfo: SelfInfo) => {
    runInAction(() => {
      this.name = selfInfo.name;
      this.roles = selfInfo.roles;
      this.education = selfInfo.education;
      this.selfIntro = selfInfo.selfIntro;
    });
  };

  clearStore = () => {
    runInAction(() => {
      this.name = "";
      this.roles = "";
      this.education = "";
      this.selfIntro = "";
      this.projects = [];
      this.table = {};
      this.notFoundTechnologies = [];
      this.notFoundReleaseMismatches = [];
      this.nextId = 0;
      this.summary = {};
      this.fileName = "";
      this.sourceDocId = null;
      this.isNativeGoogleDoc = false;
    });
  };

  clearAll = () => {
    this.clearStore();
    runInAction(() => {
      this.importResetSignal = this.importResetSignal + 1;
    });
  };

  setFileName = (name: string) => {
    runInAction(() => {
      this.fileName = name;
    });
  };

  setCvSyncStatus = (status: CvSyncStatus | null) => {
    runInAction(() => {
      this.cvSyncStatus = status;
    });
  };

  setName = (name: string) => {
    runInAction(() => {
      this.name = name;
    });
  };

  setSourceDoc = (docId: string | null, isNativeGoogleDoc: boolean) => {
    runInAction(() => {
      this.sourceDocId = docId;
      this.isNativeGoogleDoc = isNativeGoogleDoc;
    });
  };

  addEmptyProject = () => {
    const firstDate = this.projects[this.nextId - 1]?.firstDate ?? getCurrentMonth();
    const lastDate = this.projects[this.nextId - 1]?.firstDate ?? getCurrentMonth();

    this.projects.push({
      id: this.nextId,
      firstDate,
      lastDate,
      dateRange: 0,
      responsibilities: [],
      technologies: [],
      name: "",
      description: "",
    });

    this.nextId = this.nextId + 1;
  };

  addProject = (project: IProject) => {
    runInAction(() => {
      this.projects.push({
        ...project,
        id: this.nextId,
      });

      this.updateProjectsSummaryAndTable();
      this.nextId = this.nextId + 1;
    });
  };

  setDate = (id: number, firstDate: string, range: number) => {
    runInAction(() => {
      const targetProject = this.projects.find((obj) => obj.id === id);

      if (targetProject) {
        targetProject.firstDate = firstDate;
        targetProject.dateRange = range;
      }
      this.updateProjectsSummaryAndTable();
    });
  };

  setTechnologies = (id: number, technologies: string) => {
    runInAction(() => {
      const targetProject = this.projects.find((obj) => obj.id === id);
      const technologiesArr = splitStringByCommaWithoutCommasInBraces(technologies);

      if (targetProject) {
        targetProject.technologies = technologiesArr ?? [];
      }
      this.updateTable();
      this.updateSummary();
    });
  };

  setTableLink = (link?: string) => {
    runInAction(() => {
      this.tableLink = link || import.meta.env.VITE_GOOGLE_SHEET_DEPLOY;
    });
  };

  fetchTableData = async (tableLink?: string) => {
    const url = tableLink || import.meta.env.VITE_GOOGLE_SHEET_DEPLOY || "";

    try {
      // The release dates don't depend on the knowledge table - load them
      // alongside it, even if it fails.
      const [response] = await Promise.all([fetch(url), this.fetchReleaseDates()]);
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      const { data } = await response.json();

      // Обновляем состояние внутри runInAction для MobX
      runInAction(() => {
        this.technologiesMap = getTechnologiesMap(data);
        this.updateProjectsSummaryAndTable();
      });
    } catch (error) {
      console.error("Failed to fetch table data:", error);
      throw new Error("Failed to fetch table data");
    }
  };
}

export const projectsStore = new ProjectsStore();
