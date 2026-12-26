"use client";

import { useState } from "react";
import { Volvelle, volvelleIcons as ICONS, type VolvelleItem } from "@/components/motion/volvelle";

const a = (name: string, value: string, note: string) => ({ name, value, note });
const items: VolvelleItem[] = [
  {
    id: "mail",
    name: "Mail",
    key: "M",
    icon: ICONS.mail,
    value: "3",
    note: "unread messages",
    actions: [
      a("Compose", "New", "blank mail"),
      a("Unread", "3", "waiting for you"),
      a("Drafts", "1", "left unsent"),
    ],
  },
  {
    id: "calendar",
    name: "Calendar",
    key: "C",
    icon: ICONS.calendar,
    value: "12m",
    note: "until standup",
    actions: [
      a("Today", "4", "events today"),
      a("Week", "17", "events this week"),
      a("Book", "30m", "next free slot"),
    ],
  },
  {
    id: "tasks",
    name: "Tasks",
    key: "T",
    icon: ICONS.tasks,
    value: "2",
    note: "due today",
    actions: [
      a("Add", "New", "task for today"),
      a("Today", "2", "still to do"),
      a("Later", "9", "can wait"),
    ],
  },
  {
    id: "notes",
    name: "Notes",
    key: "N",
    icon: ICONS.notes,
    value: "5",
    note: "pinned notes",
    actions: [
      a("Write", "New", "empty page"),
      a("Recent", "8", "edited this week"),
      a("Pinned", "5", "kept on top"),
    ],
  },
  {
    id: "files",
    name: "Files",
    key: "F",
    icon: ICONS.files,
    value: "6",
    note: "shared with you",
    actions: [
      a("Upload", "Add", "from this device"),
      a("Recent", "11", "opened this week"),
      a("Shared", "6", "from your team"),
    ],
  },
  {
    id: "people",
    name: "People",
    key: "P",
    icon: ICONS.people,
    value: "4",
    note: "online now",
    actions: [
      a("Call", "4", "can pick up"),
      a("Message", "2", "open chats"),
      a("Invite", "Link", "to share"),
    ],
  },
  {
    id: "focus",
    name: "Focus",
    key: "O",
    icon: ICONS.focus,
    value: "25m",
    note: "ready to start",
    actions: [
      a("Short", "25m", "then a break"),
      a("Long", "50m", "then a walk"),
      a("Silent", "90m", "nobody gets in"),
    ],
  },
  {
    id: "search",
    name: "Search",
    key: "S",
    icon: ICONS.search,
    value: "Find",
    note: "anything, anywhere",
    actions: [
      a("Files", "214", "to look through"),
      a("People", "38", "in your team"),
      a("Web", "Out", "to the internet"),
    ],
  },
];

export function VolvellePreview() {
  const [selection, setSelection] = useState("");
  return (
    <div className="w-full">
      <Volvelle
        items={items}
        className="mx-auto"
        onChoose={(item, action) => setSelection(action ? `${item.name} / ${action.name}` : item.name)}
      />
      <p className="text-center text-sm text-muted-foreground" aria-live="polite">
        {selection || "Drag from the button to a tool. Keep going to see its actions."}
      </p>
    </div>
  );
}
