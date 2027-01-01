/**
 * Gets the pages of all projects, checks them, and puts them where the site builds from.
 *
 *     pnpm run pull                               the released pages of every project, and the speed page on `main`
 *     pnpm run pull --local pagurus=../pagurus    those in a folder for one project
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "smol-toml";
import { COMPONENTS, read, type Page, type Site } from "./contract.ts";

export interface Project extends Site {
  /** The name of the repository, which is also the first part of the address. */
  id: string;
  /** Such as `v0.1.3`, or nothing before the first release. */
  version: string | null;
  /** The titles of the pages by their slug. */
  titles: Record<string, string>;
}

const ROOT = resolve(import.meta.dirname, "..");
const DOCS = join(ROOT, "src/content/docs");
const DATA = join(ROOT, ".projects");
const FOLDER = "docs/site";
/** It names the version that was measured, so it's right without a release. All others describe the newest release. */
const FROM_MAIN = ["speed.md", "speed.mdx"];

const git = (folder: string, ...args: string[]) => execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

/** The tag of the newest release that's neither a draft nor a prerelease. */
async function newestRelease(id: string): Promise<string | null> {
  const token = process.env["GITHUB_TOKEN"];
  const answer = await fetch(`https://api.github.com/repos/hemocyte/${id}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (answer.status === 404) return null;
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status} to the question for the newest release of ${id}`);
  return ((await answer.json()) as { tag_name: string }).tag_name;
}

/** Puts docs/site/ of a tag or branch in a new folder. Nothing if it has none. */
function download(id: string, ref: string, into: string): string | null {
  const folder = join(into, `${id}-${ref.replaceAll("/", "-")}`);
  mkdirSync(folder);
  git(folder, "init", "--quiet");
  git(folder, "fetch", "--quiet", "--depth=1", "--filter=blob:none", `https://github.com/hemocyte/${id}.git`, ref);
  if (!git(folder, "ls-tree", "--name-only", "FETCH_HEAD", `${FOLDER}/`)) return null;
  git(folder, "remote", "add", "origin", `https://github.com/hemocyte/${id}.git`);
  git(folder, "config", "remote.origin.promisor", "true");
  git(folder, "config", "remote.origin.partialclonefilter", "blob:none");
  git(folder, "checkout", "--quiet", "FETCH_HEAD", "--", FOLDER);
  return join(folder, FOLDER);
}

/** Where the pages of a project are on this computer, and the version that they describe. */
async function find(id: string, pin: string | undefined, local: string | undefined, into: string) {
  if (local) {
    const newest = git(local, "tag", "--list", "v*", "--sort=-v:refname").split("\n")[0];
    return { folder: join(local, FOLDER), version: newest || null, from: local };
  }
  const release = await newestRelease(id);
  for (const ref of pin ? [pin] : [release, "main"]) {
    const folder = ref && download(id, ref, into);
    if (folder && !pin && ref === release) {
      const main = download(id, "main", into);
      for (const file of FROM_MAIN) {
        if (main && existsSync(join(folder, file)) && existsSync(join(main, file))) cpSync(join(main, file), join(folder, file));
      }
    }
    // The pages on `main` also name the newest release.
    if (folder) return { folder, version: pin ?? release, from: ref };
  }
  throw new Error(`hemocyte/${id} has no ${FOLDER}/${pin ? ` in ${pin}` : ""}`);
}

/** A page as Astro gets it, with the link to its source and imports for the components it uses. */
function prepared(id: string, page: Page): string {
  const edit = `https://github.com/hemocyte/${id}/edit/main/${FOLDER}/${page.file}`;
  const used = page.file.endsWith(".mdx") ? Object.keys(COMPONENTS).filter((name) => new RegExp(`<${name}\\b`).test(page.body)) : [];
  const imports = used.map((name) => {
    const from = COMPONENTS[name] as string;
    return from.endsWith(".astro") ? `import ${name} from "${from}";` : `import { ${name} } from "${from}";`;
  });
  return `---\n${page.frontmatter}\neditUrl: ${edit}\n---\n${imports.length ? `\n${imports.join("\n")}\n` : ""}${page.body}`;
}

async function main() {
  const { values } = parseArgs({ options: { local: { type: "string", multiple: true, default: [] } } });
  const local = new Map(values.local.map((given) => {
    const [id = "", folder = ""] = given.split("=");
    if (!id || !folder) throw new Error(`--local ${given} isn't NAME=FOLDER`);
    return [id, resolve(folder)] as const;
  }));
  const listed = parse(readFileSync(join(ROOT, "projects.toml"), "utf8")) as Record<string, { ref?: string }>;
  // A project that isn't listed yet can also be checked.
  const ids = [...new Set([...Object.keys(listed), ...local.keys()])];

  const into = mkdtempSync(join(tmpdir(), "hemocyte-"));
  try {
    const projects: Project[] = [];
    let wrong = 0;
    const found = await Promise.all(ids.map(async (id) => ({ id, ...(await find(id, listed[id]?.ref, local.get(id), into)) })));
    for (const entry of readdirSync(DOCS, { withFileTypes: true })) {
      if (entry.isDirectory()) rmSync(join(DOCS, entry.name), { recursive: true });
    }
    for (const { id, folder, version, from } of found) {
      if (!existsSync(folder)) throw new Error(`${folder} doesn't exist`);
      const { site, pages, problems } = read(folder);
      for (const problem of problems) console.error(`${id}: ${problem}`);
      wrong += problems.length;
      if (problems.length) continue;
      cpSync(folder, join(DOCS, id), { recursive: true, filter: (path) => !/\.(mdx?|toml)$/.test(path) });
      for (const page of pages) {
        const path = join(DOCS, id, page.file);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, prepared(id, page));
      }
      projects.push({ id, version, ...site, titles: Object.fromEntries(pages.map((page) => [page.slug, page.title])) });
      console.log(`${id}: ${pages.length} pages from ${from}`);
    }
    if (wrong) {
      console.error(`\n${wrong} ${wrong === 1 ? "problem" : "problems"}`);
      process.exitCode = 1;
      return;
    }
    mkdirSync(DATA, { recursive: true });
    writeFileSync(join(DATA, "projects.json"), `${JSON.stringify(projects, null, 2)}\n`);
  } finally {
    rmSync(into, { recursive: true });
  }
}

await main().catch((error: Error) => {
  console.error(`pull: ${error.message}`);
  process.exitCode = 1;
});
