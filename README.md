# autark8s.org

The website of [autark8s](https://github.com/a-h-i/autark8s), served at <https://autark8s.org>.

The site is built with Astro and Starlight. It holds a landing page, the vision, the release history, a support page and the documentation. The documentation is not stored here. The build reads it from the tags of the autark8s repository and renders one version per minor release.

## Run it locally

You need [Bun](https://bun.sh).

The build renders Mermaid diagrams in Playwright's Chromium. Install it once with `bunx playwright install chromium`.

```sh
bun install
AUTARK8S_REPO=<path or url> AUTARK8S_REFS=main bun run content
bun run dev
```

`bun run content` fetches the documentation into `src/content/docs/docs` and writes `src/generated`. `bun run build` writes the site to `dist/`, and `bun run preview` serves it.

## Environment variables

| Variable                | Meaning                                                                                                                                                                                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTARK8S_REPO`         | Repository to read the documentation from. A path or a URL. Defaults to the autark8s repository on GitHub. A mirror is cached in `.content-cache/`.                                                                                                         |
| `GH_TOKEN`              | Optional. Token for the GitHub API calls `bun run content` makes to read the published releases and the state of the issues and milestones named in `src/data/vision.yaml`. Unauthenticated calls work but are rate limited. A failed call fails the build. |
| `AUTARK8S_RELEASES`     | Path to a JSON file in the shape of the GitHub releases API, read in place of it. The e2e run sets it.                                                                                                                                                      |
| `AUTARK8S_VISION_STATE` | Path to a JSON file of issue and milestone states, read in place of the GitHub API. The e2e run sets it.                                                                                                                                                    |
| `AUTARK8S_RECORDING`    | Folder of the upgrade recording, read in place of `src/data/recording`. The e2e run sets it.                                                                                                                                                                |
| `AUTARK8S_REFS`         | Comma-separated refs to build. `main` builds a `dev` version from the main branch. When unset, the build uses the newest patch tag `vX.Y.Z` of each minor and fails if there is none.                                                                       |

## The releases page

`/releases/` lists the published `vX.Y.Z` releases of autark8s, highest version first, each linking to its GitHub release, whose description holds the notes. The content step reads them from the GitHub API and writes `src/generated/releases.json`. Drafts and prereleases are left out. The old `/docs/*/releases/` URLs redirect to `/releases/`, and a release's old notes page to its GitHub release.

## The upgrade recording

The landing page's first band plays a terminal recording of a Kubernetes upgrade, read from `src/data/recording/`. Without that folder the page has no such band. A folder that lacks a file or breaks a rule below fails `bun run content`, apart from the one rule it can't check.

- `upgrade.cast`: the recording, in asciicast v2, 64 columns wide so that a phone can show it. The waiting is cut in the file itself, without `idle_time_limit`.
- `still.ansi`: the recording's last frame as text with its colour codes, as `tmux capture-pane -e -p` prints it. It is shown before playing and without JavaScript.
- `upgrade.json`: facts of the recorded run.
  - `cluster`, `controlPlanes`, `workers`: the cluster's name and its number of nodes.
  - `version`: the Kubernetes version it moved to, as `vX.Y.Z`.
  - `minutes`: how long the real upgrade took, measured and rounded to whole minutes.
  - `requests`, `failedRequests`: how often the app was asked for a page during the whole upgrade, and how often it did not answer. The page says that the app keeps answering, so `failedRequests` must be 0.

The page also says that the app is asked for a page once a second, from start to end: from before the sync starts until after it ends. This is the rule that `bun run content` can't check: whoever makes the recording compares the probe's log with it: one request for every second, without a gap.

The words around it are in `src/components/landing/UpgradeDemo.astro`.

## The vision page

`/vision/` is built from `src/data/vision.yaml`. The content step checks the file and reads from GitHub whether each item's issue is closed as completed, then writes `src/generated/vision.json`. A daily scheduled run keeps the page current.

## Tests

- `bun run test` runs the unit tests, including the pre-commit hook's.
- `bun run e2e` runs the browser tests with Playwright. They build a fixture repository into the same output folders, so run the real `content` and `build` afterwards.
- `bun run lint` runs ESLint, with type-checked rules for TypeScript and Astro. It reads the generated JSON in `src/generated`, so run `bun run content` once first.
- `bun run format` formats every file with Prettier; `bun run format:check` only checks. CI runs both checks.
- `bun run check:dist` checks the built site in `dist/`.
- `scripts/pre-commit` is a git hook that refuses a commit whose staged files Prettier would change, and formats them in the working tree to stage again. Entering the repo in a shell with `mise activate` installs it, moving a different existing hook to `pre-commit.old`; `scripts/pre-commit --install` does the same by hand.
- `mise run lint-workflows` lints the GitHub workflows with actionlint and zizmor, at the versions pinned in `mise.toml`. After changing a version there, run `mise lock` and commit `mise.lock`.

## Deployment

A GitHub Actions workflow builds the site on every pull request, on every push to `main`, on a manual run, daily, and when autark8s publishes a release. Runs build the newest patch tag `vX.Y.Z` of each minor among the tags with a published GitHub release (not a draft, not a prerelease), or the `main` documentation when there is none. A tag without a published release is never built. Pull requests never deploy. The site is deployed to GitHub Pages from `main` once autark8s has a published release.

## The brand package

`brand/` is published to npm as [`@autark8s/brand`](https://www.npmjs.com/package/@autark8s/brand) by `.github/workflows/brand.yml`, when a push to `main` carries a version in `brand/package.json` that npm doesn't have. `brand/README.md` says what the package holds and how to choose the version. `bun scripts/brand/package.ts` packs it into `dist-brand/` and compares it with the published version.

npm trusts the workflow (trusted publishing), so there is no npm token. The trusted publisher is set on the package's npm settings page: repository `a-h-i/autark8s.org`, workflow `brand.yml`, environment `npm`.

## Licence

[MPL-2.0](LICENSE). The fonts in `brand/fonts/` are under the SIL Open Font License 1.1, in the `OFL-*.txt` files beside them. The recording's player, [asciinema-player](https://github.com/asciinema/asciinema-player), is under the Apache License 2.0.
