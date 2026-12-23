"use client";

import {
  ToolResult,
  ToolResultOutput,
  type ToolResultStatus,
} from "@/components/agents/tool-result";

export function TestRun({
  output,
  status,
  onRetry,
}: {
  /** Everything the command has printed so far. */
  output: string;
  status: ToolResultStatus;
  onRetry: () => void;
}) {
  return (
    <ToolResult
      tool="terminal.run"
      title={status === "running" ? "Running tests" : "Tests finished"}
      kind="terminal"
      status={status}
      copyText={output}
      onRetry={onRetry}
      maxHeight={150}
    >
      <ToolResultOutput>{output}</ToolResultOutput>
    </ToolResult>
  );
}
