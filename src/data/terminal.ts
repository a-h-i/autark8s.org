// A transcript of the autark8s CLI's own output; whole lines may be left out, never cut.
export type TerminalLine = { kind: 'command' | 'continuation' | 'output' | 'omitted' | 'hint'; text: string };

export const terminalTitle = '~/infra';
export const terminalLabel = 'autark8s CLI';

export const terminalLines: TerminalLine[] = [
  { kind: 'command', text: 'autark8s init infra' },
  { kind: 'output', text: 'made infra an autark8s project' },
  { kind: 'output', text: 'created autark8s.yaml' },
  { kind: 'output', text: 'created mise.toml' },
  { kind: 'output', text: 'created ansible/requirements.yml' },
  { kind: 'omitted', text: '… 13 more files' },
  { kind: 'hint', text: 'next: run `mise trust && mise install && mise lock` in the project' },
  { kind: 'command', text: 'cd infra' },
  { kind: 'command', text: 'autark8s add host epyc-7502 \\' },
  { kind: 'continuation', text: '  --address 198.51.100.13 --region fsn1.hetzner \\' },
  { kind: 'continuation', text: '  --read-hardware' },
  { kind: 'output', text: 'created topology/hosts/epyc-7502.yaml' },
  { kind: 'hint', text: 'next, once the file describes the host:' },
  {
    kind: 'hint',
    text: '  autark8s-host-luks-init: gives the host its disk passphrase, in ansible/inventory/host_vars/epyc-7502.sops.yaml',
  },
  {
    kind: 'hint',
    text: '  add ansible/inventory/group_vars/hosts.sops.yaml once, for every host: alloy_ingest_password',
  },
];
