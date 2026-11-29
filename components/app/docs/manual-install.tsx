"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "use-intl";
import { CodeBlock } from "@/components/app/docs/code-block";
import { Link } from "@/lib/navigation";
import type { SourceBundle } from "@/lib/source-cache";
import { loadSourceFile } from "@/lib/source-file-fn";
import { CopyButton } from "./copy-button";

/** All files as one text, each under a comment with its path. */
function allFilesText(bundle: SourceBundle) {
  return Promise.all(bundle.files.map((file) => loadSourceFile(file.hash))).then((loaded) =>
    loaded.map((file, index) => `// ${bundle.files[index].path}\n${file?.code ?? ""}`).join("\n\n"),
  );
}

/**
 * The shadcn-free install path: install the packages, add the theme once,
 * then the files at their paths. The files themselves are read in the Code
 * tab's browser; this lists them and copies them all at once.
 */
export function ManualInstall({ bundle }: { bundle: SourceBundle }) {
  const t = useTranslations("Docs.install");
  const { dependencies, files } = bundle;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl bg-card px-5 py-4 text-sm text-muted-foreground">
        {t.rich("themeNotice", {
          code: (chunks) => (
            <code className="rounded bg-foreground/5 px-1.5 py-0.5 font-mono text-xs text-foreground">
              {chunks}
            </code>
          ),
          link: (chunks) => (
            <Link
              href="/docs/theme"
              className="inline-flex items-center gap-1 text-foreground underline underline-offset-4"
            >
              {chunks}
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          ),
        })}
      </div>

      {dependencies ? (
        <section>
          <h3 className="text-sm font-medium text-foreground">{t("dependencies")}</h3>
          <div className="mt-3">
            <CodeBlock {...dependencies} />
          </div>
        </section>
      ) : null}

      <section>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium text-foreground">
            {t("addFiles", { count: files.length })}
          </h3>
          <CopyButton
            text={() => allFilesText(bundle)}
            label={t("copyAll")}
            eventLabel={`all:${files[0]?.path ?? ""}`}
          />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{t("filesHint")}</p>
        <ul className="mt-3 max-h-72 overflow-y-auto rounded-2xl border border-border py-2 font-mono text-xs">
          {files.map((file) => (
            <li key={file.hash} className="flex items-center gap-3 px-4 py-1">
              <span className="min-w-0 flex-1 truncate text-foreground">{file.path}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{file.lines}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
