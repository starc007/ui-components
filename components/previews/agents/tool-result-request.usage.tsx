"use client";

import { AgentCode } from "@/components/agents/agent-code";
import { ToolResult } from "@/components/agents/tool-result";

const RESPONSE = `{
  "error": "rate_limit_exceeded",
  "retryAfter": 30,
  "requestId": "req_8f21"
}`;

export function FailedRequest({ onRetry }: { onRetry: () => void }) {
  return (
    <ToolResult
      tool="http.request"
      title="Request failed"
      kind="request"
      status="error"
      meta="429"
      copyText={RESPONSE}
      onRetry={onRetry}
      collapseOnComplete={false}
      maxHeight={150}
    >
      <AgentCode code={RESPONSE} language="json" />
    </ToolResult>
  );
}
