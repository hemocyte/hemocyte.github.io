import { readFileSync } from "node:fs";
import type { APIRoute } from "astro";
import { projectOf, projects } from "~/projects.ts";

export const getStaticPaths = () => projects.map(({ id }) => ({ params: { project: id } }));

/** The mark on the dark color of the project, for the tab of the browser. */
export const GET: APIRoute = ({ params }) => {
  const id = params["project"] as string;
  const mark = readFileSync(`src/content/docs/${id}/mark.svg`, "utf8").replace(/^[\s\S]*?<svg /, '<svg width="1024" height="1024" ');
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="150" fill="${projectOf(id)?.colors.dark}"/>${mark}</svg>`,
  );
};
