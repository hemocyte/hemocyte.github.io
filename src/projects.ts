import { readFileSync } from "node:fs";
import type { Project } from "../scripts/pull.ts";

export type { Project };

/** What `pnpm run pull` found, in the order of projects.toml. */
export const projects: Project[] = JSON.parse(readFileSync(".projects/projects.json", "utf8"));

/** The project of an address such as `pagurus/install`. */
export const projectOf = (id: string) => projects.find((project) => project.id === id.split("/")[0]);

export const colorsOf = ({ colors }: Project) => `--dark:${colors.dark};--bright:${colors.bright}`;
