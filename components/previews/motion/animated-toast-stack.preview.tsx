"use client";

import { Toaster, toast } from "@/components/motion/animated-toast-stack";
import { Button } from "@/components/motion/button/base";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const examples: Array<{ label: string; run: () => void }> = [
  { label: "Plain", run: () => toast("Link copied") },
  { label: "Success", run: () => toast.success("Changes saved") },
  { label: "Error", run: () => toast.error("Couldn't reach the server") },
  { label: "Warning", run: () => toast.warning("Storage almost full") },
  {
    label: "Promise",
    run: () =>
      toast.promise(wait(1600).then(() => "beui.dev"), {
        loading: "Publishing",
        success: (site) => `Published to ${site}`,
        error: "Couldn't publish",
      }),
  },
  {
    label: "Action",
    run: () =>
      toast("Moved 4 items to trash", {
        action: { label: "Undo", onClick: () => toast.success("Restored 4 items") },
      }),
  },
  {
    label: "Cancel",
    run: () =>
      toast("Delete this draft?", {
        cancel: { label: "Keep", onClick: () => {} },
        action: { label: "Delete", onClick: () => toast("Draft deleted") },
        duration: 8000,
      }),
  },
  {
    label: "Description",
    run: () =>
      toast.success("Invite sent", {
        description: "Maya will get an email shortly.",
        closeButton: true,
      }),
  },
  {
    label: "Rich colors",
    run: () => toast.error("Payment failed", { richColors: true }),
  },
];

export function AnimatedToastStackPreview() {
  return (
    <div className="flex min-h-72 w-full flex-col items-center justify-center gap-4">
      <Toaster sound />
      <div className="flex max-w-md flex-wrap items-center justify-center gap-2">
        {examples.map((example) => (
          <Button key={example.label} variant="secondary" size="sm" onClick={example.run}>
            {example.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
