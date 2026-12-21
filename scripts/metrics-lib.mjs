/** @typedef {{number:number,title:string,body?:string|null,labels?:Array<string|{name:string}>,createdAt?:string,mergedAt:string|null,headRef?:string,commits?:Array<{authorDate:string|null}>,files?:string[],reviews?:unknown[]}} PullRequest */
/** @typedef {{message:string,committedAt:string}} Commit */
/** @typedef {{createdAt:string,closedAt:string|null}} Incident */
/** @typedef {{headBranch:string,createdAt:string,conclusion:string|null}} WorkflowRun */

/** @param {number[]} values */
export function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Nearest-rank percentile, rounded up to the next observation. @param {number[]} values */
export function p85(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.85) - 1];
}

/** @param {PullRequest[]} prs */
export function leadTimes(prs) {
  return prs.flatMap((pr) => {
    const dates = (pr.commits ?? [])
      .map((commit) => commit.authorDate)
      .filter((date) => date !== null)
      .sort();
    const first = dates[0];
    return pr.mergedAt && first
      ? [(Date.parse(pr.mergedAt) - Date.parse(first)) / 3_600_000]
      : [];
  });
}

/** @param {number} mergeCount @param {string} since @param {string} until */
export function deploymentsPerWeek(mergeCount, since, until) {
  const days = Math.max(
    1,
    (Date.parse(until) - Date.parse(since)) / 86_400_000 + 1,
  );
  return mergeCount / (days / 7);
}

/** @param {{labels?: Array<string|{name:string}>, body?: string|null}} pr */
export function agentAssisted(pr) {
  const labels = (pr.labels ?? []).map((label) =>
    typeof label === "string" ? label : label.name,
  );
  if (labels.some((label) => label.toLowerCase() === "agent-generated"))
    return true;
  const body = pr.body ?? "";
  const marker = body.match(/Agent-assisted\s*:\s*[ \t]*([^\r\n]+)/i);
  if (marker && !/^no/i.test(marker[1].trim())) return true;
  const lines = body.split(/\r?\n/);
  const heading = lines.findIndex((line) =>
    /^\s*#{1,6}\s+Agent-assisted work\s*#*\s*$/i.test(line),
  );
  if (heading < 0) return false;
  const nextHeading = lines.findIndex(
    (line, index) => index > heading && /^\s*#{1,6}\s+/.test(line),
  );
  return lines
    .slice(heading + 1, nextHeading < 0 ? undefined : nextHeading)
    .some((line) => /^\s*-\s*\[x\]\s*Yes\b/i.test(line));
}

/** @param {PullRequest[]} prs @param {Commit[]} commits @param {Incident[]} incidents */
export function changeFailureRate(prs, commits, incidents) {
  const failed = new Set();
  for (const pr of prs) {
    const merged = Date.parse(pr.mergedAt ?? "");
    const failedByRevert = commits.some((commit) => {
      const date = Date.parse(commit.committedAt);
      const title = commit.message.split(/\r?\n/, 1)[0];
      return (
        (/^revert\b/i.test(title) || /revert/i.test(title)) &&
        date >= merged &&
        date <= merged + 7 * 86_400_000
      );
    });
    const failedByIncident = incidents.some((incident) => {
      const created = Date.parse(incident.createdAt);
      return created >= merged && created <= merged + 7 * 86_400_000;
    });
    if (failedByRevert || failedByIncident) failed.add(pr.number);
  }
  return {
    rate: prs.length ? failed.size / prs.length : null,
    failedPrNumbers: [...failed].sort((a, b) => a - b),
  };
}

/** @param {Incident[]} incidents */
export function restoreTimes(incidents) {
  return incidents.flatMap((incident) =>
    incident.closedAt
      ? [
          (Date.parse(incident.closedAt) - Date.parse(incident.createdAt)) /
            60_000,
        ]
      : [],
  );
}

/** @param {PullRequest[]} agentPrs @param {PullRequest[]} mergedPrs */
export function reworkPrs(agentPrs, mergedPrs) {
  return agentPrs
    .filter((agent) =>
      mergedPrs.some((later) => {
        if (later.number === agent.number || !/^fix/i.test(later.title))
          return false;
        const elapsed =
          Date.parse(later.mergedAt ?? "") - Date.parse(agent.mergedAt ?? "");
        return (
          elapsed > 0 &&
          elapsed <= 7 * 86_400_000 &&
          later.files?.some((file) => agent.files?.includes(file))
        );
      }),
    )
    .map((pr) => pr.number);
}

/** @param {WorkflowRun[]} runs */
export function ciFirstPassRate(runs) {
  const first = new Map();
  for (const run of [...runs].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  )) {
    if (!first.has(run.headBranch)) first.set(run.headBranch, run);
  }
  const passed = [...first.values()].filter(
    (run) => run.conclusion === "success",
  ).length;
  return { rate: first.size ? passed / first.size : null, n: first.size };
}

/** @param {number} n */
export function insufficientData(n) {
  return n < 5 ? `insufficient data (n=${n})` : null;
}

/** @param {number[]} values */
export function reviewRoundsSummary(values) {
  if (values.length === 0) {
    return {
      median: insufficientData(0),
      p85: insufficientData(0),
      n: 0,
    };
  }
  if (values.reduce((total, rounds) => total + rounds, 0) === 0) {
    return {
      median: "no review submissions recorded",
      p85: "no review submissions recorded",
      n: values.length,
    };
  }
  const n = values.length;
  return {
    median: insufficientData(n) ?? median(values)?.toFixed(1) ?? "n/a",
    p85: insufficientData(n) ?? p85(values)?.toFixed(1) ?? "n/a",
    n,
  };
}
