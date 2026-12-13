import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { annotatedPaths } from '../../src/data/repo-tree';

const PROJECT_ROOT = 'examples/reference';

export type RepoOptions = { brokenLinkIn?: 'v0.1.1' | 'v0.2.0' };

function git(dir: string, ...args: string[]): void {
  const r = Bun.spawnSync([
    'git',
    '-C',
    dir,
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@t',
    '-c',
    'commit.gpgsign=false',
    '-c',
    'tag.gpgsign=false',
    ...args,
  ]);
  if (r.exitCode !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr.toString()}`);
}

function put(dir: string, path: string, text: string): void {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
}

const NAV = `index: docs/getting-started.md
sections:
  - label: Quickstart
    pages:
      - page: docs/getting-started.md
        route: quickstart
  - label: Runbooks
    route: runbooks
    index: docs/runbooks/README.md
    pages:
      - page: docs/runbooks/new-app.md
        label: Add an app
        was: [runbooks/old-name]
  - label: Procedures
    route: procedures
    index: docs/procedures/README.md
    pages: []
  - label: Architecture
    route: architecture
    pages:
      - design/layout.md
      - group: More
        route: more
        pages:
          - web-docs/why.md
`;

const WHY = `# Why this exists

Back to [layout](../design/layout.md).

\`\`\`mermaid
flowchart TD
  check{"Known key?"} -- no --> refuse["Refuse the server"]:::refuse
  check -- yes --> install["Install"]:::stop
\`\`\`

<!-- tabs -->
**mise** (default)

\`\`\`sh
mise use -g github:a-h-i/autark8s
\`\`\`

**Release archive**

Download the archive and put \`bin/autark8s\` on your \`PATH\`.
<!-- /tabs -->
`;

const STEPS = `
1. Install the CLI:

   <!-- tabs -->
   **Homebrew**

   \`\`\`sh
   brew install autark8s
   \`\`\`

   **Archive**

   Unpack it onto your \`PATH\`.
   <!-- /tabs -->

2. Run \`autark8s init\`.
`;

function newApp(link: string): string {
  return `# New app\n\nSee [the procedures](${link}) and [layout](../../design/layout.md#names).\n`;
}

function commit(dir: string, tag: string): void {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-m', tag);
  git(dir, 'tag', tag);
}

// Builds a repo (v0.1.x with the default layout, v0.2.0 with web-docs/nav.yaml and the component catalogue) with the reference project's topology, every annotated path and tags v0.1.0, v0.1.1, v0.2.0 and v0.3.0-rc.1.
export function makeRepo(dir: string, options: RepoOptions = {}): void {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-b', 'main');
  put(dir, '.github/security-key.asc', 'TEST KEY\n');
  const link = (tag: string) => (options.brokenLinkIn === tag ? '../procedures/gone.md' : '../procedures/README.md');

  put(dir, 'docs/getting-started.md', '# Getting started\n\nRead the [runbooks](runbooks/README.md).\n');
  put(dir, 'docs/runbooks/README.md', '# Runbooks\n\n- [New app](new-app.md)\n');
  put(dir, 'docs/runbooks/new-app.md', newApp(link('v0.1.0')));
  put(dir, 'docs/procedures/README.md', '# Procedures\n\nNothing yet in @AUTARK8S_TAG@.\n');
  put(dir, 'design/layout.md', '# Layout\n\n## Names\n\nThe topology lives in [topology](../topology).\n');
  put(dir, 'design/assets/README.md', '# Assets\n');
  put(dir, 'topology/README.md', '# Topology\n');
  const project = join(dir, PROJECT_ROOT);
  cpSync(join(import.meta.dir, 'topology'), join(project, 'topology'), { recursive: true });
  for (const path of annotatedPaths(
    ['observability', 'ci', 'example-forgejo'],
    ['host-1', 'host-2', 'host-3', 'host-4'],
  )) {
    if (!existsSync(join(project, path))) put(project, path.endsWith('/') ? `${path}.gitkeep` : path, '');
  }
  commit(dir, 'v0.1.0');

  put(dir, 'docs/runbooks/old.md', '# Old runbook\n\nBack to [new app](new-app.md).\n');
  put(dir, 'docs/runbooks/new-app.md', newApp(link('v0.1.1')));
  commit(dir, 'v0.1.1');

  rmSync(join(dir, 'docs/runbooks/old.md'));
  put(dir, 'docs/runbooks/new-app.md', newApp(link('v0.2.0')) + STEPS);
  cpSync(join(import.meta.dir, 'stack'), dir, { recursive: true });
  put(dir, 'web-docs/nav.yaml', NAV);
  put(dir, 'web-docs/why.md', WHY);
  put(dir, 'docs/releases/v0.2.0.md', '# v0.2.0\n\nUpgrade with [the guide](upgrading-from-v0.1.md).\n');
  put(dir, 'docs/releases/v0.2.1.md', '# v0.2.1\n\nFixes.\n');
  put(dir, 'docs/releases/upgrading-from-v0.1.md', '# Upgrading from v0.1\n\nSee [v0.2.0](v0.2.0.md).\n');
  commit(dir, 'v0.2.0');

  put(dir, 'docs/getting-started.md', '# Getting started\n\nRelease candidate.\n');
  commit(dir, 'v0.3.0-rc.1');
}
