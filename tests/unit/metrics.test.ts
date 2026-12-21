import { describe, expect, it } from "vitest";
import {
  agentAssisted,
  changeFailureRate,
  ciFirstPassRate,
  deploymentsPerWeek,
  leadTimes,
  median,
  p85,
  reworkPrs,
  restoreTimes,
  reviewRoundsSummary,
  insufficientData,
} from "../../scripts/metrics-lib.mjs";

describe("delivery metric functions", () => {
  it("calculates median and nearest-rank p85", () => {
    expect(median([1, 5, 3, 2, 4])).toBe(3);
    expect(median([])).toBeNull();
    expect(p85([1, 2, 3, 4, 5])).toBe(5);
    expect(p85([])).toBeNull();
  });

  it("calculates lead times and deployments per week", () => {
    expect(
      leadTimes([
        {
          number: 1,
          title: "change",
          mergedAt: "2026-01-03",
          commits: [{ authorDate: "2026-01-01" }],
        },
      ]),
    ).toEqual([48]);
    expect(deploymentsPerWeek(6, "2026-01-01", "2026-01-15")).toBeCloseTo(2.8);
    expect(deploymentsPerWeek(0, "2026-01-01", "2026-01-01")).toBe(0);
    expect(leadTimes([{ number: 2, title: "empty", mergedAt: null }])).toEqual(
      [],
    );
  });

  it("detects reverts and computes failure rate", () => {
    expect(
      changeFailureRate(
        [
          { number: 1, title: "change", mergedAt: "2026-01-01" },
          { number: 2, title: "change", mergedAt: "2026-01-20" },
        ],
        [{ message: 'Revert "change"', committedAt: "2026-01-05" }],
        [],
      ),
    ).toEqual({ rate: 0.5, failedPrNumbers: [1] });
    expect(
      changeFailureRate(
        [{ number: 3, title: "change", mergedAt: "2026-01-01" }],
        [
          {
            message: "chore: revert earlier change",
            committedAt: "2026-01-02",
          },
        ],
        [],
      ).failedPrNumbers,
    ).toEqual([3]);
    expect(
      changeFailureRate(
        [{ number: 4, title: "incident", mergedAt: "2026-01-01" }],
        [],
        [{ createdAt: "2026-01-02", closedAt: null }],
      ),
    ).toEqual({ rate: 1, failedPrNumbers: [4] });
    expect(changeFailureRate([], [], [])).toEqual({
      rate: null,
      failedPrNumbers: [],
    });
    expect(
      changeFailureRate(
        [
          { number: 8, title: "change", mergedAt: "2026-01-01" },
          { number: 3, title: "change", mergedAt: "2026-01-01" },
        ],
        [],
        [
          { createdAt: "2026-01-02", closedAt: null },
          { createdAt: "2026-01-02", closedAt: null },
        ],
      ).failedPrNumbers,
    ).toEqual([3, 8]);
  });

  it("calculates incident restore times", () => {
    expect(
      restoreTimes([{ createdAt: "2026-01-01", closedAt: "2026-01-02" }]),
    ).toEqual([1440]);
    expect(restoreTimes([])).toEqual([]);
    expect(restoreTimes([{ createdAt: "2026-01-01", closedAt: null }])).toEqual(
      [],
    );
  });

  it("detects agent assistance from canonical labels and body markers", () => {
    expect(agentAssisted({ labels: ["agent-generated"] })).toBe(true);
    expect(
      agentAssisted({
        body: "The workflow edits were reviewed. Agent-assisted: workflow edits drafted with Codex, then checked.",
      }),
    ).toBe(true);
    expect(agentAssisted({ body: "Agent-assisted: no" })).toBe(false);
    expect(
      agentAssisted({ body: "### Agent-assisted work\n- [x] Yes\n- [ ] No" }),
    ).toBe(true);
    expect(agentAssisted({ labels: ["other"], body: "No agent work." })).toBe(
      false,
    );
  });

  it("counts rework for overlapping files in a later fix PR within seven days", () => {
    expect(
      reworkPrs(
        [
          {
            number: 1,
            title: "Add feature",
            mergedAt: "2026-01-01",
            files: ["src/a.ts"],
          },
        ],
        [
          {
            number: 2,
            title: "fix: repair feature",
            mergedAt: "2026-01-05",
            files: ["src/a.ts"],
          },
        ],
      ),
    ).toEqual([1]);
    expect(
      reworkPrs(
        [{ number: 1, title: "feature", mergedAt: "2026-01-01", files: ["a"] }],
        [
          {
            number: 1,
            title: "fix self",
            mergedAt: "2026-01-02",
            files: ["a"],
          },
          {
            number: 2,
            title: "feature follow-up",
            mergedAt: "2026-01-02",
            files: ["a"],
          },
          {
            number: 3,
            title: "fix later",
            mergedAt: "2026-01-10",
            files: ["a"],
          },
          {
            number: 4,
            title: "fix other file",
            mergedAt: "2026-01-02",
            files: ["b"],
          },
        ],
      ),
    ).toEqual([]);
  });

  it("calculates CI first-pass rate by each branch's first run", () => {
    expect(
      ciFirstPassRate([
        {
          headBranch: "feat/a",
          createdAt: "2026-01-01",
          conclusion: "failure",
        },
        {
          headBranch: "feat/a",
          createdAt: "2026-01-02",
          conclusion: "success",
        },
        {
          headBranch: "feat/b",
          createdAt: "2026-01-01",
          conclusion: "success",
        },
      ]),
    ).toEqual({ rate: 0.5, n: 2 });
    expect(ciFirstPassRate([])).toEqual({ rate: null, n: 0 });
  });

  it("uses the insufficient-data threshold", () => {
    expect(insufficientData(4)).toBe("insufficient data (n=4)");
    expect(insufficientData(5)).toBeNull();
  });

  it("reports no review submissions when the total is zero", () => {
    expect(reviewRoundsSummary([0, 0, 0])).toEqual({
      median: "no review submissions recorded",
      p85: "no review submissions recorded",
      n: 3,
    });
  });

  it("reports insufficient data for an empty review cohort", () => {
    expect(reviewRoundsSummary([])).toEqual({
      median: "insufficient data (n=0)",
      p85: "insufficient data (n=0)",
      n: 0,
    });
  });

  it("summarizes review submissions and keeps the insufficient-data threshold", () => {
    expect(reviewRoundsSummary([0, 2, 0, 0, 0])).toEqual({
      median: "0.0",
      p85: "2.0",
      n: 5,
    });
    expect(reviewRoundsSummary([0, 1])).toEqual({
      median: "insufficient data (n=2)",
      p85: "insufficient data (n=2)",
      n: 2,
    });
  });
});
