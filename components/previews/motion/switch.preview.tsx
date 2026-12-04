"use client";

import { useId, useState } from "react";
import { Switch } from "@/components/motion/switch";

export function SwitchPreview() {
  const [on, setOn] = useState(true);
  const notificationsId = useId();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Switch
          id={notificationsId}
          aria-label="Enable notifications for this device"
          data-testid="notifications"
          sound
          checked={on}
          onCheckedChange={setOn}
        />
        <label htmlFor={notificationsId} className="cursor-pointer text-sm">
          Enable notifications
        </label>
      </div>
      <Switch sound checked={false} onCheckedChange={() => {}} label="Off" />
      <Switch checked disabled onCheckedChange={() => {}} label="Disabled" />
    </div>
  );
}
