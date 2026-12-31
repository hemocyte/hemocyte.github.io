import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import type { StarlightRouteData } from "@astrojs/starlight/route-data";
import { colorsOf, projectOf, projects } from "./projects.ts";

type Entry = StarlightRouteData["sidebar"][number];
type Link = Extract<Entry, { type: "link" }>;

const links = (entries: Entry[]): Link[] => entries.flatMap((entry) => (entry.type === "link" ? [entry] : links(entry.entries)));

/** Limits the sidebar, the previous and next page, and the head of a page to its own project. */
export const onRequest = defineRouteMiddleware(({ locals }) => {
  const route = locals.starlightRoute;
  const project = projectOf(route.id);
  // astro.config.ts gives each project one group, whose first link is the first page.
  const own = project && route.sidebar[projects.indexOf(project)];
  if (!project || own?.type !== "group") return;

  const pages = links(own.entries);
  const at = pages.findIndex((page) => page.isCurrent);
  route.pagination = { prev: pages[at - 1], next: pages[at + 1] };
  route.sidebar = own.entries.slice(1);
  route.siteTitle = project.name;
  route.siteTitleHref = `/${project.id}/`;

  const { title } = route.entry.data;
  for (const tag of route.head) {
    if (tag.tag === "title") tag.content = title === project.name ? title : `${title} | ${project.name}`;
    if (tag.attrs?.["rel"] === "shortcut icon") tag.attrs["href"] = `/${project.id}/icon.svg`;
  }
  route.head.push({ tag: "style", attrs: {}, content: `:root{${colorsOf(project)}}` });
});
