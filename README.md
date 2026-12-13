# autark8s.org

The website of [autark8s](https://github.com/a-h-i/autark8s), served at <https://autark8s.org>.

The site is built with Astro and Starlight. It holds a landing page, the vision, the release history and the documentation. The documentation is not stored here. The build reads it from the tags of the autark8s repository and renders one version per minor release.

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
| `AUTARK8S_REFS`         | Comma-separated refs to build. `main` builds a `dev` version from the main branch. When unset, the build uses the newest patch tag `vX.Y.Z` of each minor and fails if there is none.                                                                       |

## The releases page

`/releases/` lists the published `vX.Y.Z` releases of autark8s, highest version first, each linking to its GitHub release, whose description holds the notes. The content step reads them from the GitHub API and writes `src/generated/releases.json`. Drafts and prereleases are left out. The old `/docs/*/releases/` URLs redirect to `/releases/`, and a release's old notes page to its GitHub release.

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
