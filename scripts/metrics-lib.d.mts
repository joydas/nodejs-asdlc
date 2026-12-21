export interface PullRequest {
  number: number;
  title: string;
  body?: string | null;
  labels?: Array<string | { name: string }>;
  createdAt?: string;
  mergedAt: string | null;
  headRef?: string;
  commits?: Array<{ authorDate: string | null }>;
  files?: string[];
  reviews?: unknown[];
}
export interface Commit {
  message: string;
  committedAt: string;
}
export interface Incident {
  createdAt: string;
  closedAt: string | null;
}
export interface WorkflowRun {
  headBranch: string;
  createdAt: string;
  conclusion: string | null;
}
export function median(values: number[]): number | null;
export function p85(values: number[]): number | null;
export function leadTimes(prs: PullRequest[]): number[];
export function deploymentsPerWeek(
  mergeCount: number,
  since: string,
  until: string,
): number;
export function agentAssisted(
  pr: Pick<PullRequest, "labels" | "body">,
): boolean;
export function changeFailureRate(
  prs: PullRequest[],
  commits: Commit[],
  incidents: Incident[],
): { rate: number | null; failedPrNumbers: number[] };
export function restoreTimes(incidents: Incident[]): number[];
export function reworkPrs(
  agentPrs: PullRequest[],
  mergedPrs: PullRequest[],
): number[];
export function ciFirstPassRate(runs: WorkflowRun[]): {
  rate: number | null;
  n: number;
};
export function insufficientData(n: number): string | null;
export function reviewRoundsSummary(values: number[]): {
  median: string;
  p85: string;
  n: number;
};
