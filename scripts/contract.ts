/** What a project has to have in docs/site/, and the check for it. The README explains it. */
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "smol-toml";
import { parse as parseYaml } from "yaml";

export interface Group {
  label: string;
  pages: string[];
}

export interface Site {
  name: string;
  description: string;
  colors: { dark: string; bright: string };
  sidebar: Group[];
}

export interface Page {
  /** The path in docs/site/ without the extension, such as `install`. */
  slug: string;
  file: string;
  title: string;
  frontmatter: string;
  body: string;
}

/** The components for .mdx pages, and where they come from. A page uses them without an import. */
export const COMPONENTS: Record<string, string> = {
  ...Object.fromEntries(
    ["Badge", "Card", "CardGrid", "FileTree", "LinkCard", "Steps", "TabItem", "Tabs"].map((name) => [name, "@astrojs/starlight/components"]),
  ),
  Bars: "~/components/Bars.astro",
};

/** The text on the dark color, the text on the bright one, and the background of the light mode. */
const CREAM = "#fff3ec";
const INK = "#10201a";
const PAPER = "#fffdfb";

export function contrast(one: string, other: string): number {
  const light = (color: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const part = Number.parseInt(color.slice(at, at + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [low, high] = [light(one), light(other)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

/** The body of a page without its code, where any text is allowed. */
function withoutCode(body: string): string {
  return body.replace(/^( *)(`{3,}|~{3,})[\s\S]*?^\s*\2[`~]*\s*$/gm, "").replace(/(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g, "");
}

function isTable(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads docs/site/ in `folder`. If `problems` isn't empty, the rest may be incomplete. */
export function read(folder: string): { site: Site; pages: Page[]; problems: string[] } {
  const problems: string[] = [];
  const site: Site = { name: "", description: "", colors: { dark: "", bright: "" }, sidebar: [] };
  const pages: Page[] = [];

  const only = (table: Record<string, unknown>, known: string[], where: string) => {
    for (const key of Object.keys(table)) {
      if (!known.includes(key)) problems.push(`${where} has the unknown field \`${key}\`. It can have ${known.join(", ")}`);
    }
  };
  const text = (table: Record<string, unknown>, key: string, where: string) => {
    const value = table[key];
    if (typeof value === "string" && value.trim()) return value;
    problems.push(`${where} needs \`${key}\`, a text`);
    return "";
  };

  const files = readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((name) => {
    const found = lstatSync(join(folder, name));
    if (found.isSymbolicLink()) problems.push(`${name} is a symbolic link, which the site doesn't follow`);
    return found.isFile();
  });

  // site.toml
  let table: Record<string, unknown> = {};
  if (!files.includes("site.toml")) problems.push("site.toml is missing");
  else {
    try {
      table = parse(readFileSync(join(folder, "site.toml"), "utf8"));
    } catch (error) {
      return { site, pages, problems: [`site.toml isn't valid TOML: ${(error as Error).message}`] };
    }
    only(table, ["name", "description", "colors", "sidebar"], "site.toml");
    site.name = text(table, "name", "site.toml");
    site.description = text(table, "description", "site.toml");
    const colors = isTable(table["colors"]) ? table["colors"] : {};
    only(colors, ["dark", "bright"], "[colors] in site.toml");
    for (const name of ["dark", "bright"] as const) {
      const color = colors[name];
      if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) site.colors[name] = color.toLowerCase();
      else problems.push(`[colors] in site.toml needs \`${name}\`, a color such as "#0b4a4f"`);
    }
    const { dark, bright } = site.colors;
    const pairs: [string, string, string, string][] = [
      ["dark", dark, "the light text on it", CREAM],
      ["dark", dark, "the light page behind it", PAPER],
      ["bright", bright, "the dark text on it", INK],
    ];
    for (const [name, color, what, other] of pairs) {
      if (color && contrast(color, other) < 4.5) {
        problems.push(`The color \`${name}\` has a contrast of ${contrast(color, other).toFixed(1)} to ${what}, which is ${other}. It needs 4.5`);
      }
    }
    if (!Array.isArray(table["sidebar"])) problems.push("site.toml needs at least one [[sidebar]]");
    else {
      for (const [at, group] of table["sidebar"].entries()) {
        const where = `[[sidebar]] number ${at + 1} in site.toml`;
        if (!isTable(group)) {
          problems.push(`${where} isn't a table`);
          continue;
        }
        only(group, ["label", "pages"], where);
        const listed = group["pages"];
        if (Array.isArray(listed) && listed.length && listed.every((page) => typeof page === "string")) {
          site.sidebar.push({ label: text(group, "label", where), pages: listed });
        } else problems.push(`${where} needs \`pages\`, a list of pages such as ["install", "use"]`);
      }
    }
  }

  // mark.svg
  if (!files.includes("mark.svg")) problems.push("mark.svg is missing. It's the logo without a background");
  else if (!/<svg[^>]*\sviewBox="/.test(readFileSync(join(folder, "mark.svg"), "utf8"))) problems.push("mark.svg has no `viewBox`");

  // The pages
  for (const file of files.filter((name) => /\.mdx?$/.test(name))) {
    const slug = file.replace(/\.mdx?$/, "");
    if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(slug)) problems.push(`${file} needs a name of small letters, digits and hyphens, because it's part of the address`);
    if (pages.some((page) => page.slug === slug)) problems.push(`${slug} is there as .md and as .mdx`);
    const source = readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n");
    const [whole, frontmatter = ""] = /^---\n([\s\S]*?)\n---\n/.exec(source) ?? [""];
    const body = source.slice(whole.length);
    let fields: unknown;
    try {
      fields = parseYaml(frontmatter);
    } catch (error) {
      problems.push(`${file} has a frontmatter that isn't valid YAML: ${(error as Error).message.split("\n")[0]}`);
      continue;
    }
    const data = isTable(fields) ? fields : {};
    only(data, ["title", "description"], `The frontmatter of ${file}`);
    const title = text(data, "title", `The frontmatter of ${file}`);
    text(data, "description", `The frontmatter of ${file}`);
    const plain = withoutCode(body);
    if (/^# /m.test(plain)) problems.push(`${file} has a heading with one #. The title comes from the frontmatter, so start with ##`);
    if (/<(script|style|iframe)\b/i.test(plain)) problems.push(`${file} has a <script>, <style> or <iframe>. The site has the layout and the styles`);
    if (file.endsWith(".mdx")) {
      if (/^(import|export)\s/m.test(plain)) problems.push(`${file} has an import or export. The components work without one`);
      for (const [, name = ""] of plain.matchAll(/<([A-Z]\w*)/g)) {
        if (!(name in COMPONENTS)) problems.push(`${file} uses <${name}>, which the site doesn't have. It has ${Object.keys(COMPONENTS).join(", ")}`);
      }
    }
    pages.push({ slug, file, title, frontmatter, body });
  }

  // install.sh, which the site serves as it is. People pipe it into `sh`, which isn't always bash.
  if (files.includes("install.sh") && !readFileSync(join(folder, "install.sh"), "utf8").startsWith("#!/bin/sh\n")) {
    problems.push("install.sh needs #!/bin/sh as its first line");
  }

  // Both ways between the sidebar and the pages
  if (!pages.some((page) => page.slug === "index")) problems.push("index.md is missing. It's the first page of the project");
  const listed = site.sidebar.flatMap((group) => group.pages);
  for (const [at, page] of listed.entries()) {
    if (page === "index") problems.push("The sidebar in site.toml lists index, which the name of the project already links to");
    else if (!pages.some((found) => found.slug === page)) problems.push(`The sidebar in site.toml lists ${page}, and there's no ${page}.md or ${page}.mdx`);
    if (listed.indexOf(page) !== at) problems.push(`The sidebar in site.toml lists ${page} twice`);
  }
  for (const page of pages) {
    if (page.slug !== "index" && !listed.includes(page.slug)) problems.push(`${page.file} isn't in the sidebar in site.toml`);
  }
  for (const file of files) {
    if (!/\.(mdx?|png|jpe?g|webp|avif|gif|svg)$/.test(file) && !["site.toml", "install.sh"].includes(file)) problems.push(`${file} is neither a page nor an image`);
  }
  return { site, pages, problems };
}
