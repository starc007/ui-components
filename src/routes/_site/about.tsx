import { createFileRoute } from "@tanstack/react-router";
import { loaderHead } from "@/lib/head";
import { AboutPage, getAboutPage } from "../-pages/about-page";

export const Route = createFileRoute("/_site/about")({
  loader: () => getAboutPage(),
  head: loaderHead,
  component: function Page() {
    return <AboutPage data={Route.useLoaderData()} />;
  },
});
