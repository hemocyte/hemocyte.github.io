import { existsSync, readFileSync } from "node:fs";
import type { APIRoute } from "astro";
import { projects } from "~/projects.ts";

const scriptOf = (id: string) => `src/content/docs/${id}/install.sh`;

/** Only for the projects that have one. */
export const getStaticPaths = () => projects.filter(({ id }) => existsSync(scriptOf(id))).map(({ id }) => ({ params: { project: id } }));

/** The script that installs the program, exactly as the newest release has it. */
export const GET: APIRoute = ({ params }) => new Response(readFileSync(scriptOf(params["project"] as string)));
