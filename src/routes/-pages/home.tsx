import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import type { NativePhone } from "@/components/app/landing/native-phones";
import { nativeComponentPath } from "@/lib/component-paths";
import { isComponentNew } from "@/lib/component-status";
import { native } from "@/lib/native";

/** Native components whose clips show the most in a few seconds. */
const FEATURED_NATIVE = ["tabs", "color-picker", "alert", "swipeable-list"];
/** How many phones new launches may take, as the web wall leads with its two newest. */
const NEW_PHONES = 2;

// The native catalog holds every file's source, so it is read here at build
// time and only the clips reach the page.
export const getHomePage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    // Launches still in their New week lead, newest first; the featured
    // components fill the rest.
    const now = Date.now();
    const launches = native.components
      .filter((c) => c.clips.dark && isComponentNew({ badge: "new", launchedAt: c.launchedAt }, now))
      .sort((a, b) => (b.launchedAt ?? "").localeCompare(a.launchedAt ?? ""))
      .slice(0, NEW_PHONES)
      .map((c) => c.slug);
    const slugs = [...new Set([...launches, ...FEATURED_NATIVE])].slice(0, FEATURED_NATIVE.length);
    const phones: NativePhone[] = slugs.flatMap((slug) => {
      const component = native.components.find((c) => c.slug === slug);
      return component
        ? [
            {
              slug,
              title: component.title,
              href: nativeComponentPath(slug),
              clips: component.clips,
              ...(launches.includes(slug) ? { launchedAt: component.launchedAt } : {}),
            },
          ]
        : [];
    });
    return { phones };
  });
