import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { SiteFooter } from "@/components/app/chrome/site-footer";
import { ABOUT_PATH, type AboutSection, aboutCopy } from "@/lib/about";
import { type Metadata, pageMetadata } from "@/lib/head";

export type AboutPageData = {
  metadata: Metadata;
  heading: string;
  intro: string;
  sections: AboutSection[];
  linksHeading: string;
  links: { label: string; href: string }[];
};

export const getAboutPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async (): Promise<AboutPageData> => {
    const { title, description, ...copy } = aboutCopy();
    return {
      metadata: pageMetadata({
        path: ABOUT_PATH,
        title,
        description,
        types: { "text/markdown": `${ABOUT_PATH}.md` },
      }),
      ...copy,
    };
  });

export function AboutPage({ data }: { data: AboutPageData }) {
  return (
    <>
      <article className="mx-auto min-w-0 max-w-3xl px-4 py-16">
        <header>
          <h1 className="text-3xl font-medium tracking-tight text-foreground">{data.heading}</h1>
          <p className="mt-6 leading-7 text-muted-foreground">{data.intro}</p>
        </header>
        {data.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-xl font-medium tracking-tight text-foreground">{section.heading}</h2>
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-3 leading-7 text-muted-foreground">
                {paragraph}
              </p>
            ))}
            {section.list?.length ? (
              <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-7 text-muted-foreground">
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <section className="mt-10">
          <h2 className="text-xl font-medium tracking-tight text-foreground">{data.linksHeading}</h2>
          <ul className="mt-3 space-y-1.5 leading-7">
            {data.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <SiteFooter />
    </>
  );
}
