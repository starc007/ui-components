"use client";

import { FileDiff, type FileDiffLine } from "@/components/agents/file-diff";

const LINES: FileDiffLine[] = [
  { id: "1", oldLine: 18, newLine: 18, content: "export async function runTask() {" },
  { id: "2", type: "removed", oldLine: 19, content: "  return execute(task);" },
  { id: "3", type: "added", newLine: 19, content: "  const result = await execute(task);" },
  { id: "4", type: "added", newLine: 20, content: "  return normalize(result);" },
  { id: "5", oldLine: 20, newLine: 21, content: "}" },
];

export function RunnerDiff() {
  // While the agent is still writing, pass the lines so far and status="streaming".
  return (
    <FileDiff
      file="src/runner.ts"
      lines={LINES}
      status="complete"
      copyText={LINES.map((line) => line.content).join("\n")}
      maxHeight={150}
    />
  );
}
