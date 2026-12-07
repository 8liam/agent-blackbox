import type { Run, ToolStep } from "../trace/trace.types";
import type { DiffRow } from "./analysis.types";
import { signature } from "./smells";

/** Aligns the tool calls of two runs by tool name with an LCS, then marks matched pairs same or changed by arguments. */
export function diffRuns(a: Run, b: Run): DiffRow[] {
  const A = a.steps.filter((s): s is ToolStep => s.kind === "tool");
  const B = b.steps.filter((s): s is ToolStep => s.kind === "tool");
  const n = A.length;
  const m = B.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i].name === B[j].name ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);

  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i].name === B[j].name && dp[i][j] === dp[i + 1][j + 1] + 1) {
      rows.push({ kind: signature(A[i]) === signature(B[j]) ? "same" : "changed", a: A[i], b: B[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) rows.push({ kind: "onlyA", a: A[i++] });
    else rows.push({ kind: "onlyB", b: B[j++] });
  }
  while (i < n) rows.push({ kind: "onlyA", a: A[i++] });
  while (j < m) rows.push({ kind: "onlyB", b: B[j++] });
  return rows;
}

export function divergenceIndex(rows: DiffRow[]): number {
  return rows.findIndex((r) => r.kind !== "same");
}
