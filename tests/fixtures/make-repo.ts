import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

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
    collapsed: true
    pages: []
  - label: Architecture
    route: architecture
    pages:
      - design/layout.md
      - group: More
        route: more
        collapsed: true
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

| Rule | Enforced by |
| --- | --- |
| A connection goes only to a cluster whose API name it sent as TLS server name; any other closes | The proxy's config, \`ansible/ansible_collections/autark8s/host/roles/api_proxy/templates/haproxy.cfg.j2\` |

| Key | On | Value | Selected by |
| --- | --- | --- | --- |
| \`autark8s.org/gateway-backend\` | A pod | \`"true"\`: Envoy's proxies may send traffic to it | The cluster-wide policy \`envoy-proxy-egress\` in \`kubernetes/configs/gateway/policies\` |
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

const SAMPLE_FLOWS = {
  version: 1,
  flows: [
    {
      id: 'add-an-app',
      label: 'Add an app',
      badge: '',
      summary: 'Add Zot to the production cluster.',
      cluster: 'production',
      steps: {
        command: {
          sentence: 'Run one command to add Zot.',
          cmd: 'autark8s cluster component add production app:zot',
          stdout: 'created kubernetes/production/apps/zot/kustomization.yaml',
        },
        diff: {
          sentence: 'Review the generated diff.',
          files: [{ path: 'kubernetes/production/apps/kustomization.yaml', status: 'M' }],
          patch:
            '--- a/kubernetes/production/apps/kustomization.yaml\n+++ b/kubernetes/production/apps/kustomization.yaml\n+  - zot',
        },
        push: {
          sentence: 'Commit and push to main.',
          cmd: 'git add -A && git commit -m "Add Zot" && git push',
        },
        cluster: {
          sentence: 'Flux reconciles these resources.',
          components: [{ id: 'zot', label: 'Zot registry', layer: 'apps' }],
          resources: [
            { kind: 'Namespace', name: 'zot', namespace: '' },
            { kind: 'HelmRelease', name: 'zot', namespace: 'zot' },
            { kind: 'NetworkPolicy', name: 'zot', namespace: 'zot' },
          ],
        },
      },
    },
    {
      id: 'add-a-component',
      label: 'Add a component',
      badge: '',
      summary: 'Enable CloudNativePG on the ci cluster.',
      cluster: 'ci',
      steps: {
        command: {
          sentence: 'Enable CloudNativePG on ci.',
          cmd: 'autark8s cluster component add ci infra:cloudnative-pg',
          stdout:
            'changed kubernetes/ci/controllers/kustomization.yaml\nchanged kubernetes/ci/configs/kustomization.yaml',
        },
        diff: {
          sentence: 'Two lines change in your repository.',
          files: [
            { path: 'kubernetes/ci/configs/kustomization.yaml', status: 'M' },
            { path: 'kubernetes/ci/controllers/kustomization.yaml', status: 'M' },
          ],
          patch:
            '--- a/kubernetes/ci/controllers/kustomization.yaml\n+++ b/kubernetes/ci/controllers/kustomization.yaml\n+  - ../../autark8s/controllers/cloudnative-pg',
        },
        push: {
          sentence: 'Commit and push to main.',
          cmd: 'git add -A && git commit -m "Enable CloudNativePG on ci" && git push',
        },
        cluster: {
          sentence: 'Flux applies controllers before configs.',
          components: [{ id: 'cloudnative-pg', label: 'CloudNativePG', layer: 'services' }],
          resources: [
            { kind: 'HelmRelease', name: 'cloudnative-pg', namespace: 'cloudnative-pg' },
            { kind: 'PrometheusRule', name: 'cloudnative-pg', namespace: 'cloudnative-pg' },
          ],
        },
      },
    },
  ],
};

// Builds a repo (v0.1.x with the default layout and no flows.json, v0.2.0 with web-docs/nav.yaml and web-docs/flows.json) with the reference project's topology and tags v0.1.0, v0.1.1, v0.2.0 and v0.3.0-rc.1.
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
  commit(dir, 'v0.1.0');

  put(dir, 'docs/runbooks/old.md', '# Old runbook\n\nBack to [new app](new-app.md).\n');
  put(dir, 'docs/runbooks/new-app.md', newApp(link('v0.1.1')));
  commit(dir, 'v0.1.1');

  rmSync(join(dir, 'docs/runbooks/old.md'));
  put(dir, 'docs/runbooks/new-app.md', newApp(link('v0.2.0')) + STEPS);
  put(dir, 'web-docs/nav.yaml', NAV);
  put(dir, 'web-docs/flows.json', `${JSON.stringify(SAMPLE_FLOWS, null, 2)}\n`);
  put(dir, 'web-docs/why.md', WHY);
  put(dir, 'docs/releases/v0.2.0.md', '# v0.2.0\n\nAdded things.\n');
  put(dir, 'docs/releases/v0.2.1.md', '# v0.2.1\n\nFixes.\n');
  commit(dir, 'v0.2.0');

  put(dir, 'docs/getting-started.md', '# Getting started\n\nRelease candidate.\n');
  commit(dir, 'v0.3.0-rc.1');
}
