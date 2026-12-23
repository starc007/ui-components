"use client";

import { Bot, Bug, FileText, ImagePlus, ScanSearch } from "lucide-react";
import { useState } from "react";
import { PromptInput } from "@/components/agents/prompt-input";

const MODELS = [
  { value: "fast", label: "Fast", icon: <Bot /> },
  { value: "thinking", label: "Thinking", icon: <Bot /> },
];

const ACTIONS = [
  {
    value: "image",
    label: "Attach image",
    description: "Add a screenshot or visual reference.",
    icon: <ImagePlus />,
  },
  {
    value: "context",
    label: "Add context",
    description: "Include a file with supporting details.",
    icon: <FileText />,
  },
];

// Type "/" in the input to list these.
const COMMANDS = [
  { value: "review", label: "Review", description: "Check the open changes", icon: <ScanSearch /> },
  { value: "fix", label: "Fix", description: "Repair a failing test", icon: <Bug /> },
];

export function Composer({
  send,
  stop,
}: {
  /** Resolves when the agent has finished replying. */
  send: (prompt: string) => Promise<void>;
  stop: () => void;
}) {
  const [loading, setLoading] = useState(false);

  const submit = async (prompt: string) => {
    setLoading(true);
    try {
      await send(prompt);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PromptInput
      models={MODELS}
      actions={ACTIONS}
      commands={COMMANDS}
      defaultModel="fast"
      loading={loading}
      onSubmit={submit}
      onStop={stop}
    />
  );
}
