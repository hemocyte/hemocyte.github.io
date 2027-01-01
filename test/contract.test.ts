import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { contrast, read } from "../scripts/contract.ts";

const page = (body = "Text.\n") => `---\ntitle: A page\ndescription: About it.\n---\n\n${body}`;
const SITE = `name = "Crab"
description = "A crab."
[colors]
dark = "#0b4a4f"
bright = "#ff8a4c"
[[sidebar]]
label = "Start"
pages = ["install"]
`;
const GOOD = { "site.toml": SITE, "mark.svg": '<svg xmlns="x" viewBox="0 0 1 1"/>', "index.md": page(), "install.mdx": page() };

/** What's wrong with the good files after these changes. `null` removes a file. */
function problems(changes: Record<string, string | null>, prepare = (_folder: string) => {}): string[] {
  const folder = mkdtempSync(join(tmpdir(), "contract-"));
  try {
    for (const [name, text] of Object.entries({ ...GOOD, ...changes })) {
      if (text === null) continue;
      mkdirSync(dirname(join(folder, name)), { recursive: true });
      writeFileSync(join(folder, name), text);
    }
    prepare(folder);
    return read(folder).problems;
  } finally {
    rmSync(folder, { recursive: true });
  }
}

test("the good files have no problems", () => assert.deepEqual(problems({}), []));
test("an install script is fine", () => assert.deepEqual(problems({ "install.sh": "#!/bin/sh\necho hi\n" }), []));

const cases: [string, Record<string, string | null>, RegExp][] = [
  ["no site.toml", { "site.toml": null }, /site\.toml is missing/],
  ["broken site.toml", { "site.toml": "name = " }, /isn't valid TOML/],
  ["an unknown field", { "site.toml": `theme = "x"\n${SITE}` }, /unknown field `theme`/],
  ["a missing name", { "site.toml": SITE.replace('name = "Crab"', "") }, /needs `name`/],
  ["a color that isn't one", { "site.toml": SITE.replace("#0b4a4f", "teal") }, /needs `dark`, a color/],
  ["a dark color that's too light", { "site.toml": SITE.replace("#0b4a4f", "#88bbbb") }, /`dark` has a contrast/],
  ["a bright color that's too dark", { "site.toml": SITE.replace("#ff8a4c", "#334455") }, /`bright` has a contrast/],
  ["no mark", { "mark.svg": null }, /mark\.svg is missing/],
  ["no index", { "index.md": null }, /index\.md is missing/],
  ["a page that isn't listed", { "use.md": page() }, /use\.md isn't in the sidebar/],
  ["a page that doesn't exist", { "install.mdx": null }, /lists install, and there's no/],
  ["index in the sidebar", { "site.toml": SITE.replace('"install"', '"install", "index"') }, /lists index/],
  ["a page that's listed twice", { "site.toml": SITE.replace('"install"', '"install", "install"') }, /lists install twice/],
  ["a page without a description", { "index.md": "---\ntitle: A\n---\n" }, /index\.md needs `description`/],
  ["more in the frontmatter", { "index.md": page().replace("title:", "template: splash\ntitle:") }, /unknown field `template`/],
  ["a second title", { "index.md": page("# Title\n") }, /heading with one #/],
  ["a script", { "index.md": page("<script>1</script>\n") }, /has a <script>/],
  ["an import", { "install.mdx": page('import X from "x";\n') }, /has an import/],
  ["an unknown component", { "install.mdx": page("<Video />\n") }, /uses <Video>/],
  ["a name with a capital", { "Use.md": page() }, /small letters/],
  ["another kind of file", { "notes.txt": "" }, /neither a page nor an image/],
  ["another script", { "sub/install.sh": "#!/bin/sh\n" }, /neither a page nor an image/],
  ["a script for bash", { "install.sh": "#!/usr/bin/env bash\n" }, /install\.sh needs #!\/bin\/sh/],
];
for (const [name, changes, expected] of cases) {
  test(name, () => {
    const found = problems(changes);
    assert.ok(found.some((problem) => expected.test(problem)), `${expected} isn't in ${JSON.stringify(found)}`);
  });
}

test("code may have anything", () => {
  const body = "```js\nimport X from 'x';\n# no title\n<script>\n```\n\nUse `<Video>` or `` <script> ``.\n\n<Tabs>\n  ```sh\n  # a comment\n  ```\n</Tabs>\n";
  assert.deepEqual(problems({ "install.mdx": page(body) }), []);
});

test("a symbolic link isn't followed", () => {
  const found = problems({}, (folder) => symlinkSync("/etc/passwd", join(folder, "passwd.png")));
  assert.match(found.join(), /symbolic link/);
});

test("contrast is that of WCAG", () => {
  assert.equal(contrast("#000000", "#ffffff"), 21);
  assert.equal(contrast("#767676", "#ffffff").toFixed(2), "4.54");
});
