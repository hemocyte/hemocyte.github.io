import { readFileSync } from "node:fs";
import type { APIRoute } from "astro";
import { projects } from "~/projects.ts";

export const getStaticPaths = () => projects.map(({ id }) => ({ params: { project: id } }));

export const GET: APIRoute = ({ params }) => new Response(readFileSync(`src/content/docs/${params["project"]}/mark.svg`));
