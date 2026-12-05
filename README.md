# autark8s.org

The website of [autark8s](https://github.com/a-h-i/autark8s), served at <https://autark8s.org>.

The site is built with Astro and Starlight. It holds a landing page and the documentation. The documentation is not stored here. The build reads it from the tags of the autark8s repository and renders one version per minor release.

## Run it locally

You need [Bun](https://bun.sh).

```sh
bun install
AUTARK8S_REPO=<path or url> AUTARK8S_REFS=main bun run content
bun run dev
```

`bun run content` fetches the documentation into `src/content/docs/docs` and writes `src/generated`. `bun run build` writes the site to `dist/`, and `bun run preview` serves it.

## Environment variables

| Variable | Meaning |
|---|---|
| `AUTARK8S_REPO` | Repository to read the documentation from. A path or a URL. Defaults to the autark8s repository on GitHub. A mirror is cached in `.content-cache/`. |
| `AUTARK8S_REFS` | Comma-separated refs to build. `main` builds a `dev` version from the main branch. When unset, the build uses the newest patch tag `vX.Y.Z` of each minor and fails if there is none. |

## Tests

- `bun run test` runs the unit tests.
- `bun run e2e` runs the browser tests with Playwright. They build a fixture repository into the same output folders, so run the real `content` and `build` afterwards.
- `bun run check:dist` checks the built site in `dist/`.

## Deployment

A GitHub Actions workflow builds the site on every pull request, on every push to `main`, on a manual run, and when autark8s publishes a release. Runs build the newest patch tag `vX.Y.Z` of each minor among the tags with a published GitHub release (not a draft, not a prerelease), or the `main` documentation when there is none. A tag without a published release is never built. Pull requests never deploy. The site is deployed to GitHub Pages from `main` once autark8s has a published release.
