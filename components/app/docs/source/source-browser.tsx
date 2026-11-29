"use client";

import { type ReactNode, useMemo, useState } from "react";
import { useTranslations } from "use-intl";
import { FileTree, FileTreeFile, FileTreeFolder } from "@/components/motion/file-tree";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";
import { loadSourceFile } from "@/lib/source-file-fn";
import { cn } from "@/lib/utils";
import { CODE_BODY_CLASS } from "../code-block";
import { CopyButton } from "../copy-button";
import { CodeHtml, sourceText } from "./code-html";

type Folder = { name: string; path: string; folders: Map<string, Folder>; files: SourceRef[] };

// Folder rows share the tree's value space with files, whose values are hashes.
const FOLDER = "dir:";

function buildTree(files: SourceRef[]): Folder {
  const root: Folder = { name: "", path: "", folders: new Map(), files: [] };
  for (const file of files) {
    const parts = file.path.split("/");
    let node = root;
    for (const part of parts.slice(0, -1)) {
      const path = node.path ? `${node.path}/${part}` : part;
      let next = node.folders.get(part);
      if (!next) {
        next = { name: part, path, folders: new Map(), files: [] };
        node.folders.set(part, next);
      }
      node = next;
    }
    node.files.push(file);
  }
  return root;
}

function renderFolder(folder: Folder): ReactNode[] {
  const folders = [...folder.folders.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((child) => (
      <FileTreeFolder key={child.path} value={`${FOLDER}${child.path}`} name={child.name}>
        {renderFolder(child)}
      </FileTreeFolder>
    ));
  const files = [...folder.files]
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((file) => <FileTreeFile key={file.hash} value={file.hash} name={file.path.split("/").pop() ?? file.path} />);
  return [...folders, ...files];
}

/** Every folder above `path`, so the tree opens on the selected file. */
function ancestors(path: string) {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, index) => `${FOLDER}${parts.slice(0, index + 1).join("/")}`);
}

/** All files as one text, each under a comment with its path. */
function allFilesText(files: SourceRef[]) {
  return Promise.all(files.map((file) => loadSourceFile(file.hash))).then((loaded) =>
    loaded.map((file, index) => `// ${files[index].path}\n${file?.code ?? ""}`).join("\n\n"),
  );
}

/**
 * Everything a component installs, one file at a time: a tree of the files
 * on the left (above, on phones) and the selected file on the right. Only the
 * first file is in the page; the others load when picked.
 */
export function SourceBrowser({ bundle, id }: { bundle: SourceBundle; id: string }) {
  const t = useTranslations("Docs.component");
  const [selected, setSelected] = useState(bundle.selected);
  const file = bundle.files.find((ref) => ref.hash === selected) ?? bundle.files[0];
  const tree = useMemo(() => buildTree(bundle.files), [bundle.files]);
  const initialFile = bundle.files.find((ref) => ref.hash === bundle.selected);
  const defaultExpanded = useMemo(
    () => (initialFile ? ancestors(initialFile.path) : []),
    [initialFile],
  );
  const dir = file.path.split("/").slice(0, -1).join("/");
  const name = file.path.split("/").pop();

  return (
    <div className="flex flex-col md:h-[520px] md:flex-row">
      <div className="max-h-48 shrink-0 overflow-y-auto border-b border-border p-2 md:max-h-none md:w-60 md:border-r md:border-b-0">
        <FileTree
          value={selected}
          onValueChange={(value) => {
            if (!value.startsWith(FOLDER)) setSelected(value);
          }}
          defaultExpandedIds={defaultExpanded}
          ariaLabel={t("files")}
          indent={12}
          classNames={{ label: "text-xs" }}
        >
          {renderFolder(tree)}
        </FileTree>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 py-2 pr-2 pl-5">
          {/* The folder path gives way first, so the file name always shows. */}
          <p className="flex min-w-0 flex-1 font-mono text-xs text-muted-foreground">
            {dir ? <span className="min-w-0 truncate">{dir}/</span> : null}
            <span className="shrink-0 font-medium text-foreground">{name}</span>
          </p>
          <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums sm:inline">
            {t("lines", { count: file.lines })}
          </span>
          <CopyButton
            text={() => allFilesText(bundle.files)}
            label={t("copyAll")}
            eventLabel={`all:${bundle.files[0]?.path ?? ""}`}
          />
          <CopyButton text={() => sourceText(file.hash)} eventLabel={file.path} />
        </div>
        <div className="max-h-[420px] min-h-0 flex-1 overflow-auto md:max-h-none">
          <CodeHtml key={file.hash} id={id} hash={file.hash} lines={file.lines} className={cn(CODE_BODY_CLASS, "pt-1")} />
        </div>
      </div>
    </div>
  );
}
