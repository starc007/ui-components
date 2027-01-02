"use client";

import { useId, useState } from "react";
import { Checkbox } from "@/components/motion/checkbox";

export function CheckboxDescriptionPreview() {
  const [comments, setComments] = useState(true);
  const [mentions, setMentions] = useState(true);
  const [digest, setDigest] = useState(false);
  const digestId = useId();

  return (
    <div className="flex w-full max-w-64 flex-col gap-3">
      <Checkbox
        checked={comments}
        onCheckedChange={setComments}
        label="Comments"
        description="Replies on threads you started."
      />
      <Checkbox
        checked={mentions}
        onCheckedChange={setMentions}
        label="Mentions"
        description="Whenever someone tags you by name."
      />
      <div className="grid gap-1">
        <label htmlFor={digestId} className="cursor-pointer text-sm">
          Weekly digest
        </label>
        <Checkbox
          id={digestId}
          checked={digest}
          onCheckedChange={setDigest}
          description="A summary of activity every Monday."
        />
      </div>
      <Checkbox
        checked={false}
        disabled
        onCheckedChange={() => {}}
        label="SMS alerts"
        description="Add a phone number to enable."
      />
    </div>
  );
}
