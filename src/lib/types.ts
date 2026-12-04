// Client-safe shapes shared by the API and the UI.
import type { StageName } from "./stages";

export type CardDTO = {
  key: string;
  id: string;
  number: number;
  title: string;
  description: string;
  acceptance: string;
  stage: StageName;
  position: number;
  sessionUrl: string | null;
  prUrl: string | null;
  baseBranch: string | null;
  buildStartedAt: string | null;
  updatedAt: string;
};

export type ActivityDTO = { id: string; actor: string; message: string; at: string };

export type ProjectSummary = {
  id: string;
  slug: string;
  name: string;
  repoFullName: string | null;
  cards: number;
  building: number;
};

export type ProjectDetail = {
  id: string;
  slug: string;
  name: string;
  description: string;
  repoFullName: string | null;
  baseBranch: string | null;
  routineId: string | null;
  hasRoutineToken: boolean;
};
