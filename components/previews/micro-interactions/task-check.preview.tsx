"use client";

import { useRef, useState } from "react";
import { TaskCheck } from "@/components/motion/task-check";
import { useAutoplay } from "./autoplay";

const TASKS = ["Review the pull request", "Write release notes", "Ship the update"];

export function TaskCheckPreview() {
  const [done, setDone] = useState([false, false, false]);
  const step = useRef(0);
  // Checks the tasks off in order, then clears them in reverse.
  const stage = useAutoplay(() => {
    const at = step.current % (TASKS.length * 2);
    step.current += 1;
    const index = at < TASKS.length ? at : TASKS.length * 2 - 1 - at;
    const value = at < TASKS.length;
    setDone((current) => current.map((item, i) => (i === index ? value : item)));
  }, 1000);

  return (
    <div {...stage} className="flex flex-col gap-3">
      {TASKS.map((task, index) => (
        <TaskCheck
          key={task}
          sound
          checked={done[index]}
          onCheckedChange={(value) =>
            setDone((current) => current.map((item, i) => (i === index ? value : item)))
          }
        >
          {task}
        </TaskCheck>
      ))}
    </div>
  );
}
