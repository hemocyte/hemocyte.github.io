/** Checks that every link and image in dist/ leads to a page, an anchor or a file of the site. */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const DIST = resolve(import.meta.dirname, "../dist");
const HOME = "https://hemocyte.github.io";

const pages = readdirSync(DIST, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".html"));
const sources = new Map(pages.map((name) => [name, readFileSync(join(DIST, name), "utf8")]));
const anchors = new Map([...sources].map(([name, html]) => [name, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((found) => found[1]))]));

let count = 0;
const wrong = new Set<string>();
for (const [name, html] of sources) {
  const address = new URL(name.replace(/index\.html$/, ""), `${HOME}/`);
  // The page for wrong addresses has no address of its own.
  const linked = html.replace(/<link rel="canonical"[^>]*>/g, "");
  for (const [, given = ""] of linked.matchAll(/<(?:a|img|link|source|script)\s(?:[^>]*?\s)?(?:href|src)="([^"]*)"/g)) {
    const link = given.replaceAll("&amp;", "&");
    const target = URL.parse(link, address);
    if (target?.origin !== HOME) continue;
    count++;
    const path = decodeURIComponent(target.pathname).slice(1);
    const file = !path || path.endsWith("/") ? `${path}index.html` : path;
    const full = join(DIST, file);
    if (!existsSync(full) || statSync(full).isDirectory()) wrong.add(`${address.pathname} links to ${link}, which doesn't exist`);
    else if (target.hash && file.endsWith(".html") && !anchors.get(file)?.has(decodeURIComponent(target.hash.slice(1)))) {
      wrong.add(`${address.pathname} links to ${link}, and that page has no such heading`);
    }
  }
}
for (const line of wrong) console.error(line);
console.log(`${count} links on ${pages.length} pages, ${wrong.size} wrong`);
if (!pages.length || wrong.size) process.exitCode = 1;
