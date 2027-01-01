# The site of Hemocyte

[hemocyte.github.io](https://hemocyte.github.io) has the documentation of all projects of
[Hemocyte](https://github.com/hemocyte). The pages themselves are in the repository of each project, in
`docs/site/`. This repository has the look, and puts them together.

The site shows the pages of the newest release of each project, and those on `main` as long as no release has
any. Only the page `speed` is always from `main`. It names the version that was measured, so new numbers don't
have to wait for a release. The site is built again after each release of a project and each change here, and
once a day. If something is wrong with a page, the build fails and the site stays as it was.

## Look at it

You need Node.js 26, [pnpm](https://pnpm.io/installation) and Git.

```sh
pnpm install
pnpm run pull
pnpm dev
```

`pnpm run pull` gets the pages. To see your own changes to those of a project, name its folder:

```sh
pnpm run pull --local pagurus=../pagurus
```

Run it again after each change. The search only works in the real build, with `pnpm build` and `pnpm preview`.

## What a project needs

| File in `docs/site/` | What it is |
| --- | --- |
| `site.toml` | The name, the colors and the sidebar |
| `mark.svg` | The logo without a background, with a `viewBox` |
| `index.md` | The first page, at `/pagurus/` |
| Other `.md` and `.mdx` files | One page each. `install.md` is at `/pagurus/install/` |
| Images | For the pages, next to them or in folders |
| `install.sh` | If there is one, `curl -fsSL https://hemocyte.github.io/pagurus/install.sh \| sh` gets it. It starts with `#!/bin/sh` |

Then add the project to [projects.toml](projects.toml).
[hemocyte/.github](https://github.com/hemocyte/.github/blob/main/docs/documentation.md) has the jobs that check
the pages in the project's CI, and update the site after a release.

### site.toml

All fields are required.

```toml
name = "Pagurus"
description = "Finds mistakes in Dockerfiles, and in the shell scripts inside them."

[colors]
dark = "#0b4a4f"
bright = "#ff8a4c"

[[sidebar]]
label = "Start"
pages = ["install", "use"]
```

`dark` is the background of the sidebar and of code, and the color of headings. `bright` marks the current page
and other small things. They need enough contrast to the text on them, which `pnpm run pull` checks.

Each `[[sidebar]]` is a group. It lists files without their extension, in the order of the site. Every page has to
be in one, except for `index`.

### Pages

A page starts with a title and a description. The description is for search engines and previews of links.

```md
---
title: Install
description: How to download Pagurus, or build it yourself.
---
```

Then it's Markdown as on GitHub, also with notes such as `> [!NOTE]`. Start with `##`, because the title is the
only `#`.

- Link to another page of the project by its file, such as `[Install](install.md)` or
  `[macOS](install.md#macos)`. Use the full address for other files in the repository, and `/limulus/` for
  another project.
- A name after the language of a code block shows as its title, as in ` ```yaml title=".hadolint.yaml" `.
- An `.mdx` page can also use `<Tabs>`, `<TabItem>`, `<Steps>`, `<FileTree>`, `<Card>`, `<CardGrid>`,
  `<LinkCard>` and `<Badge>` of [Starlight](https://starlight.astro.build/components/using-components/), and
  [`<Bars>`](src/components/Bars.astro) for a chart. They work without an `import`, and a page can't have one.
- Imports, `<script>` and `<style>` aren't allowed, so that all projects look alike and keep working when the site
  changes.

## If a release has a broken page

Set the project to an older tag in [projects.toml](projects.toml) until it's fixed:

```toml
[pagurus]
ref = "v0.1.3"
```

Then all its pages are from that tag, also `speed`.

## Where things are

| Place | What it has |
| --- | --- |
| [scripts/contract.ts](scripts/contract.ts) | The check for `docs/site/` |
| [scripts/pull.ts](scripts/pull.ts) | Gets the pages of all projects |
| [scripts/check-links.ts](scripts/check-links.ts) | The check for links, which `pnpm build` runs |
| [src/styles/theme.css](src/styles/theme.css) | The look |
| [src/components](src/components) | The parts of Starlight that look different here, and `<Bars>` |
| [src/route.ts](src/route.ts) | Limits the sidebar of a page to its project |

`pnpm test` runs the tests, and `pnpm check` checks the types.

The code is under the [MIT license](LICENSE).
