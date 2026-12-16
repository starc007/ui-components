"use client";

import {
  AnimatedToastStack,
  type ToastInput,
  useAnimatedToastStack,
} from "@/components/motion/animated-toast-stack";
import { Button } from "@/components/motion/button/base";

export function AnimatedToastStackPreview() {
  const { toasts, showToast, updateToast, dismissToast, pause, resume } = useAnimatedToastStack({
    limit: 5,
  });

  const examples: Array<{ label: string; run: () => void }> = [
    { label: "Plain", run: () => showToast({ title: "Link copied" }) },
    { label: "Success", run: () => showToast({ status: "success", title: "Changes saved" }) },
    { label: "Error", run: () => showToast({ status: "error", title: "Couldn't reach the server" }) },
    { label: "Warning", run: () => showToast({ status: "warning", title: "Storage almost full" }) },
    {
      label: "Promise",
      run: () => {
        const id = showToast({ status: "loading", title: "Publishing", duration: 0 });
        window.setTimeout(() => {
          updateToast(id, { status: "success", title: "Published", duration: 4000 });
        }, 1600);
      },
    },
    {
      label: "Undo",
      run: () => {
        const toast: ToastInput = {
          title: "Moved 4 items to trash",
          action: { label: "Undo", onClick: ({ id }) => dismissToast(id) },
        };
        showToast(toast);
      },
    },
    {
      label: "Description",
      run: () =>
        showToast({
          status: "success",
          title: "Invite sent",
          description: "Maya will get an email shortly.",
          closeButton: true,
        }),
    },
  ];

  return (
    <div className="flex min-h-72 w-full flex-col items-center justify-center gap-4">
      <AnimatedToastStack
        sound
        toasts={toasts}
        onDismiss={dismissToast}
        onPause={pause}
        onResume={resume}
        position="bottom-center"
        placement="fixed"
      />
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
