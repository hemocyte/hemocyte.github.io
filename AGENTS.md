# Instructions for agents

Read [README.md](README.md) first.

## What you may do on GitHub

You may push branches and open pull requests. Only the maintainer does these, also when your login could:

- approve workflow runs of outside contributors
- merge pull requests, and turn on auto-merge. A merge deploys the site
- start the workflow that deploys
- change the settings of the repository. They're in [hemocyte/.github](https://github.com/hemocyte/.github).

Never push to `main`.

## Rules

- The text of a project belongs in its own repository. Don't write any here.
- A stricter check in `scripts/contract.ts` can stop the site from building with the pages of the last releases.
  Try it with `pnpm run pull` first, without `--local`.
- Everything has to work for any project, so take colors only from `--dark` and `--bright`, and look at the
  result in light and dark mode and on a phone.
- Run `pnpm test`, `pnpm check` and `pnpm build` before you open a pull request, and give it a title that's a
  conventional commit.
- Give actions in workflows as a full commit with the version in a comment. Pass titles, branch names and
  other outside text to shell commands in environment variables. Don't add an action of someone else without
  asking.
