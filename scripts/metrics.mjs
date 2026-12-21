#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import {
  agentAssisted,
  changeFailureRate,
  ciFirstPassRate,
  deploymentsPerWeek,
  insufficientData,
  leadTimes,
  median,
  p85,
  reworkPrs,
  reviewRoundsSummary,
  restoreTimes,
} from "./metrics-lib.mjs";

const DAY = 86_400_000;
const now = new Date();
const today = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, "0"),
  String(now.getDate()).padStart(2, "0"),
].join("-");
const options = parseArgs(process.argv.slice(2));
const since =
  options.since ?? new Date(Date.now() - 30 * DAY).toISOString().slice(0, 10);
const until = options.until ?? today;
if (!isDate(since) || !isDate(until) || since > until)
  fail("--since/--until must be valid YYYY-MM-DD dates with since <= until");
const repo = options.repo ?? inferRepo();
if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) fail("--repo must be in owner/name form");

const data = options.fixtures
  ? readFixtures(options.fixtures)
  : await fetchData(repo, since, until);
const allPrs = data.pullRequests.map(normalizePr);
const mergedPrs = allPrs.filter(
  (pr) => pr.mergedAt && inRange(pr.mergedAt, since, until),
);
const agentPrs = allPrs.filter(
  (pr) => inRange(pr.createdAt ?? "", since, until) && agentAssisted(pr),
);
const mergedAgentPrs = mergedPrs.filter(agentAssisted);
const mergedAgentCohort = agentPrs.filter((pr) => pr.mergedAt);
const failures = changeFailureRate(
  mergedPrs,
  data.commits.map(normalizeCommit),
  data.incidents.map(normalizeIncident),
);
const rangedIncidents = data.incidents
  .map(normalizeIncident)
  .filter((incident) => inRange(incident.createdAt, since, until));
const restore = restoreTimes(rangedIncidents);
const firstPass = ciFirstPassRate(
  data.workflowRuns
    .map(normalizeRun)
    .filter((run) => inRange(run.createdAt, since, until)),
);
const rework = reworkPrs(mergedAgentPrs, mergedPrs);
const reviewRounds = mergedAgentPrs.map((pr) => pr.reviews.length);
const agentReworkRate = mergedAgentPrs.length
  ? rework.length / mergedAgentPrs.length
  : null;

const definitions = [
  [
    "Deployment frequency",
    "Merges to main / weeks in selected range",
    "Merged pull requests",
    "PROXY: merge to main, no deploy target yet.",
  ],
  [
    "Lead time for changes",
    "First commit author date to merged_at; median and p85 hours",
    "PR commit author dates and merged_at",
    "One author and no deploy target limit interpretation. Rebased commits keep their original author dates, so lead time can be understated for rebased branches.",
  ],
  [
    "Change failure rate",
    "PR merges followed within 7 days by a revert on main or incident issue / merges",
    "Main commits and issues labelled incident",
    "Failures are listed by PR number; incident linkage is temporal.",
  ],
  [
    "Time to restore",
    "Incident created_at to closed_at; median and p85 minutes",
    "Issues labelled incident",
    "Open incidents have no restore duration.",
  ],
  [
    "Agent-assisted PR share",
    "Agent-assisted PRs created in range / all PRs created in range",
    "PR label or body",
    "Agent-assisted means label agent-generated or qualifying body line.",
  ],
  [
    "Agent-assisted merge rate",
    "Agent-assisted PRs created in range that are merged / agent-assisted PRs created in range",
    "PR state and merged_at",
    "Includes only PRs returned for the main base branch.",
  ],
  [
    "Agent review rounds",
    "Review submissions per merged agent-assisted PR; median and p85",
    "PR reviews",
    "Review submissions are GitHub review records.",
  ],
  [
    "Agent rework within 7 days",
    "Agent PRs followed by merged title starting fix within 7 days with overlapping files / merged agent PRs",
    "Merged PR titles and file lists",
    "Only merged rework PRs are counted.",
  ],
  [
    "CI first-pass rate",
    "PR branches whose first ci.yml pull_request run succeeded / branches with a run",
    "GitHub Actions workflow runs",
    "Only the first observed run per head branch is used.",
  ],
];
const lines = [
  "# Delivery metrics",
  "",
  "## Definitions and assumptions",
  "",
  "| Metric | Formula | Data source | Caveat |",
  "| --- | --- | --- | --- |",
  ...definitions.map((row) => `| ${row.join(" | ")} |`),
  "",
  `**Range:** ${since} to ${until}  `,
  `**Repository:** ${repo}`,
  "",
  "One author and no deploy target limit interpretation.",
  "",
  "## Results",
  "",
  "| Metric | Result | n |",
  "| --- | --- | ---: |",
];
addResult(
  lines,
  "Deployment frequency (merges/week)",
  deploymentsPerWeek(mergedPrs.length, since, until),
  mergedPrs.length,
  (value) => value.toFixed(2),
);
addSummary(lines, "Lead time for changes (hours)", leadTimes(mergedPrs));
addResult(
  lines,
  "Change failure rate",
  failures.rate,
  mergedPrs.length,
  percent,
);
if (rangedIncidents.length === 0)
  lines.push("| Time to restore (minutes) | no incidents in range (n=0) | 0 |");
else addSummary(lines, "Time to restore (minutes)", restore);
const createdPrCount = allPrs.filter((pr) =>
  inRange(pr.createdAt ?? "", since, until),
).length;
addResult(
  lines,
  "Agent-assisted PR share",
  createdPrCount ? agentPrs.length / createdPrCount : null,
  createdPrCount,
  percent,
);
addResult(
  lines,
  "Agent-assisted merge rate",
  agentPrs.length ? mergedAgentCohort.length / agentPrs.length : null,
  agentPrs.length,
  percent,
);
const reviewSummary = reviewRoundsSummary(reviewRounds);
lines.push(
  `| Agent review rounds median | ${reviewSummary.median} | ${reviewSummary.n} |`,
  `| Agent review rounds p85 | ${reviewSummary.p85} | ${reviewSummary.n} |`,
);
addResult(
  lines,
  "Agent rework within 7 days",
  agentReworkRate,
  mergedAgentPrs.length,
  percent,
);
addResult(lines, "CI first-pass rate", firstPass.rate, firstPass.n, percent);
lines.push(
  "",
  `**Failed PRs:** ${failures.failedPrNumbers.length ? failures.failedPrNumbers.map((number) => `#${number}`).join(", ") : "none"}`,
  "",
);
const markdown = lines.join("\n");
if (options.out) writeFileSync(resolve(options.out), markdown, "utf8");
process.stdout.write(markdown);

function parseArgs(args) {
  const parsed = {};
  for (let i = 0; i < args.length; i += 1) {
    const key = args[i];
    if (!["--since", "--until", "--repo", "--out", "--fixtures"].includes(key))
      fail(`Unknown option: ${key}`);
    const value = args[i + 1];
    if (!value || value.startsWith("--")) fail(`Missing value for ${key}`);
    parsed[key.slice(2)] = value;
    i += 1;
  }
  return parsed;
}
function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}
function isDate(value) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}
function inRange(value, start, end) {
  return Boolean(
    value && value.slice(0, 10) >= start && value.slice(0, 10) <= end,
  );
}
function inferRepo() {
  try {
    const remote = execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
    }).trim();
    const match = remote.match(
      /(?:github\.com[:/])([^/]+\/[^/.]+?)(?:\.git)?$/i,
    );
    if (match) return match[1];
  } catch {
    /* handled below */
  }
  fail("Could not infer owner/name from git remote origin; pass --repo");
  return "";
}
function readFixtures(directory) {
  const read = (name) =>
    JSON.parse(readFileSync(resolve(directory, name), "utf8"));
  try {
    return {
      pullRequests: read("pull-requests.json"),
      commits: read("commits.json"),
      incidents: read("incidents.json"),
      workflowRuns: read("workflow-runs.json"),
    };
  } catch (error) {
    fail(
      `Could not read metrics fixtures from ${directory}: ${error instanceof Error ? error.message : "invalid fixture"}`,
    );
  }
  return { pullRequests: [], commits: [], incidents: [], workflowRuns: [] };
}
function api(repoName, endpoint, jq = ".[]") {
  const gh = process.env.GH_PATH || findGh();
  try {
    const output = execFileSync(
      gh,
      ["api", "--paginate", "--jq", jq, `repos/${repoName}/${endpoint}`],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    return output
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch (error) {
    const stderr =
      error instanceof Error && "stderr" in error
        ? String(error.stderr ?? "").trim()
        : "";
    const status =
      error && typeof error === "object" && "status" in error
        ? String(error.status)
        : error && typeof error === "object" && "code" in error
          ? String(error.code)
          : "unknown";
    const detail = redactDiagnostic(
      stderr || `gh exited with status ${status}`,
    );
    throw new Error(
      `GitHub CLI request failed for repos/${repoName}/${endpoint}${detail ? `: ${detail}` : ""}`,
    );
  }
}
function redactDiagnostic(value) {
  return value
    .replace(
      /\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)\b/gi,
      "[REDACTED]",
    )
    .replace(/\bBearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(
      /\b(token|authorization|password|secret)(\s*[:=]\s*)\S+/gi,
      "$1$2[REDACTED]",
    );
}
function findGh() {
  if (process.platform !== "win32") return "gh";
  try {
    const found = execFileSync("where.exe", ["gh"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).split(/\r?\n/)[0];
    if (found) return found;
  } catch {
    /* use the standard Windows install path */
  }
  return "C:\\Program Files\\GitHub CLI\\gh.exe";
}
async function fetchData(repoName, start, end) {
  const prs = api(repoName, "pulls?state=all&base=main&per_page=100");
  const selected = prs.filter(
    (pr) =>
      inRange(pr.created_at ?? "", start, end) ||
      inRange(pr.merged_at ?? "", start, end),
  );
  const pullRequests = selected.map((pr) => ({
    ...pr,
    commits: api(repoName, `pulls/${pr.number}/commits?per_page=100`).map(
      (commit) => ({ authorDate: commit.commit?.author?.date ?? null }),
    ),
    files: api(repoName, `pulls/${pr.number}/files?per_page=100`).map(
      (file) => file.filename,
    ),
    reviews: api(repoName, `pulls/${pr.number}/reviews?per_page=100`),
  }));
  const failureWindowEnd = new Date(Date.parse(`${end}T00:00:00Z`) + 7 * DAY)
    .toISOString()
    .slice(0, 10);
  const commits = api(
    repoName,
    `commits?sha=main&since=${start}T00:00:00Z&until=${failureWindowEnd}T23:59:59Z&per_page=100`,
  ).map((commit) => ({
    message: commit.commit?.message ?? "",
    committedAt: commit.commit?.committer?.date ?? "",
  }));
  const incidents = api(
    repoName,
    `issues?labels=incident&state=all&since=${start}&per_page=100`,
  ).filter(
    (issue) =>
      !issue.pull_request && inRange(issue.created_at ?? "", start, end),
  );
  const workflowRuns = api(
    repoName,
    `actions/workflows/ci.yml/runs?event=pull_request&created=${start}..${end}&per_page=100`,
    ".workflow_runs[]",
  );
  return { pullRequests, commits, incidents, workflowRuns };
}
function normalizePr(pr) {
  return {
    number: pr.number,
    title: pr.title,
    body: pr.body,
    labels: pr.labels ?? [],
    createdAt: pr.createdAt ?? pr.created_at,
    mergedAt: pr.mergedAt ?? pr.merged_at ?? null,
    headRef: pr.headRef ?? pr.head?.ref,
    commits: (pr.commits ?? []).map((commit) => ({
      authorDate: commit.authorDate ?? commit.commit?.author?.date ?? null,
    })),
    files: (pr.files ?? []).map((file) =>
      typeof file === "string" ? file : file.filename,
    ),
    reviews: pr.reviews ?? [],
  };
}
function normalizeCommit(commit) {
  return {
    message: commit.message ?? commit.commit?.message ?? "",
    committedAt: commit.committedAt ?? commit.commit?.committer?.date ?? "",
  };
}
function normalizeIncident(incident) {
  return {
    createdAt: incident.createdAt ?? incident.created_at,
    closedAt: incident.closedAt ?? incident.closed_at ?? null,
  };
}
function normalizeRun(run) {
  return {
    headBranch: run.headBranch ?? run.head_branch,
    createdAt: run.createdAt ?? run.created_at,
    conclusion: run.conclusion,
  };
}
function percent(value) {
  return `${(value * 100).toFixed(1)}%`;
}
function addResult(rows, name, value, n, formatter) {
  rows.push(
    `| ${name} | ${insufficientData(n) ?? (value === null ? "n/a" : formatter(value))} | ${n} |`,
  );
}
function addSummary(rows, name, values) {
  const n = values.length;
  rows.push(
    `| ${name} median | ${insufficientData(n) ?? (n ? median(values).toFixed(1) : "n/a")} | ${n} |`,
  );
  rows.push(
    `| ${name} p85 | ${insufficientData(n) ?? (n ? p85(values).toFixed(1) : "n/a")} | ${n} |`,
  );
}
